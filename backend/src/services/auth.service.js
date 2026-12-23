/**
 * Registration, login and logout. Passwords are hashed with bcrypt (salted, cost 10).
 */
const bcrypt = require('bcryptjs');
const config = require('../config');
const { transaction } = require('../db');
const userMapper = require('../mappers/user.mapper');
const userLanguageMapper = require('../mappers/userLanguage.mapper');
const languageMapper = require('../mappers/language.mapper');
const { getUserLanguages } = require('./userLanguage.service');
const { toPublicUser } = require('../models/user.model');
const { signToken } = require('../utils/token');
const { badRequest, unauthorized, forbidden, conflict } = require('../utils/httpError');
const CODES = require('../utils/errorCodes');
const { NATIVE_LEVEL } = require('../utils/constants');

/** The user as returned by /auth/me, /auth/login and /users/me. */
function getProfile(userId) {
  const user = userMapper.findById(userId);
  return { ...toPublicUser(user), languages: getUserLanguages(userId) };
}

async function register(data) {
  const email = data.email.toLowerCase();
  if (data.nativeLanguageId === data.learningLanguageId) {
    throw badRequest('Native language and learning language must be different');
  }
  if (!languageMapper.exists(data.nativeLanguageId) || !languageMapper.exists(data.learningLanguageId)) {
    throw badRequest('Selected language does not exist');
  }
  if (userMapper.findByEmail(email)) {
    throw conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(data.password, config.bcryptRounds);

  // The user and both language rows are created together or not at all
  const userId = transaction(() => {
    const id = userMapper.insert({ email, passwordHash, displayName: data.displayName, country: data.country });
    userLanguageMapper.insert(id, data.nativeLanguageId, 'native', NATIVE_LEVEL);
    userLanguageMapper.insert(id, data.learningLanguageId, 'learning', data.learningLevel);
    return id;
  });

  return { token: signToken(userMapper.findById(userId)), user: getProfile(userId) };
}

async function login(email, password) {
  const user = userMapper.findByEmail(email.toLowerCase());
  // Same message for unknown email and wrong password, so accounts cannot be discovered
  const passwordMatches = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!passwordMatches) {
    throw unauthorized('Invalid email or password', CODES.INVALID_CREDENTIALS);
  }
  if (user.status === 'blocked') {
    throw forbidden('Your account has been blocked by an administrator', CODES.ACCOUNT_BLOCKED);
  }
  return { token: signToken(user), user: getProfile(user.id) };
}

/** Revokes every token issued to this user so far. */
function logout(userId) {
  userMapper.incrementTokenVersion(userId);
}

module.exports = { register, login, logout, getProfile };
