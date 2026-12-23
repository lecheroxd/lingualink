/**
 * Own profile (update, password, delete account) and public profiles of other users.
 */
const bcrypt = require('bcryptjs');
const config = require('../config');
const userMapper = require('../mappers/user.mapper');
const { getProfile } = require('./auth.service');
const { getUserLanguages } = require('./userLanguage.service');
const { loadConnectionStates } = require('./partner.service');
const { toPublicUser } = require('../models/user.model');
const { splitByType } = require('../models/userLanguage.model');
const { computeMatch } = require('../utils/matching');
const { badRequest, unauthorized, forbidden, notFound } = require('../utils/httpError');
const CODES = require('../utils/errorCodes');

function updateProfile(userId, changes) {
  if (changes.displayName === null) throw badRequest('displayName cannot be empty');
  userMapper.updateFields(userId, changes);
  return getProfile(userId);
}

async function assertPassword(userId, password, message) {
  if (!(await bcrypt.compare(password, userMapper.findPasswordHash(userId)))) {
    throw unauthorized(message, CODES.INVALID_CREDENTIALS);
  }
}

async function changePassword(userId, currentPassword, newPassword) {
  await assertPassword(userId, currentPassword, 'Current password is incorrect');
  userMapper.updatePassword(userId, await bcrypt.hash(newPassword, config.bcryptRounds));
}

async function deleteOwnAccount(user, password) {
  if (user.role === 'admin') {
    throw forbidden('Administrator accounts cannot be deleted from the profile page');
  }
  await assertPassword(user.id, password, 'Password is incorrect');
  userMapper.deleteById(user.id);
}

/** Profile of another user, with match information and connection state. */
function getPublicProfile(viewer, id) {
  const user = userMapper.findById(id);
  const isAdmin = viewer.role === 'admin';
  // Regular users cannot see blocked accounts or administrators
  if (!user || (!isAdmin && (user.status === 'blocked' || user.role === 'admin'))) {
    throw notFound('User not found');
  }

  const languages = getUserLanguages(id);
  const profile = toPublicUser(user);
  if (!isAdmin && id !== viewer.id) {
    delete profile.email; // e-mail addresses stay private between users
  }

  const match = computeMatch(splitByType(getUserLanguages(viewer.id)), splitByType(languages));
  const connection = loadConnectionStates(viewer.id).get(id) || null;
  return { user: { ...profile, languages }, match, connection };
}

module.exports = { updateProfile, changePassword, deleteOwnAccount, getPublicProfile };
