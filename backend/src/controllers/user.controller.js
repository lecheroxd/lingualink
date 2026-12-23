/**
 * Controller for /api/users: own profile, own languages and public profiles.
 */
const userService = require('../services/user.service');
const userLanguageService = require('../services/userLanguage.service');
const { validate, parseId, requireAtLeastOneField } = require('../utils/validate');
const { ok, created, noContent } = require('../utils/response');
const { PASSWORD_PATTERN, LANGUAGE_TYPES } = require('../utils/constants');

const profileRules = {
  displayName: { type: 'string', minLength: 2, maxLength: 50 },
  country: { type: 'string', maxLength: 60 },
  bio: { type: 'string', maxLength: 500 },
};

// PUT /api/users/me
function updateProfile(req, res) {
  const data = validate(req.body, profileRules);
  requireAtLeastOneField(data);
  ok(res, { user: userService.updateProfile(req.user.id, data) });
}

// PUT /api/users/me/password
async function changePassword(req, res) {
  const data = validate(req.body, {
    currentPassword: { required: true, type: 'string' },
    newPassword: {
      required: true, type: 'string', pattern: PASSWORD_PATTERN,
      patternMessage: 'newPassword must have 8 to 64 characters, including at least one letter and one digit',
    },
  });
  await userService.changePassword(req.user.id, data.currentPassword, data.newPassword);
  ok(res, null, 'Password updated successfully');
}

// DELETE /api/users/me
async function deleteAccount(req, res) {
  const data = validate(req.body, { password: { required: true, type: 'string' } });
  await userService.deleteOwnAccount(req.user, data.password);
  noContent(res);
}

// GET /api/users/me/languages
function listLanguages(req, res) {
  ok(res, { languages: userLanguageService.getUserLanguages(req.user.id) });
}

// POST /api/users/me/languages
function addLanguage(req, res) {
  const data = validate(req.body, {
    languageId: { required: true, type: 'integer', min: 1 },
    type: { required: true, type: 'string', oneOf: LANGUAGE_TYPES },
    level: { type: 'string' },
  });
  created(res, { language: userLanguageService.addLanguage(req.user.id, data) });
}

// PUT /api/users/me/languages/:id
function updateLanguage(req, res) {
  const id = parseId(req.params.id);
  const data = validate(req.body, {
    type: { type: 'string', oneOf: LANGUAGE_TYPES },
    level: { type: 'string' },
  });
  requireAtLeastOneField(data);
  ok(res, { language: userLanguageService.updateLanguage(req.user.id, id, data) });
}

// DELETE /api/users/me/languages/:id
function removeLanguage(req, res) {
  userLanguageService.removeLanguage(req.user.id, parseId(req.params.id));
  noContent(res);
}

// GET /api/users/:id
function getPublicProfile(req, res) {
  ok(res, userService.getPublicProfile(req.user, parseId(req.params.id)));
}

module.exports = {
  updateProfile, changePassword, deleteAccount, listLanguages, addLanguage, updateLanguage, removeLanguage,
  getPublicProfile,
};
