/**
 * Administration: platform statistics and user management.
 */
const userMapper = require('../mappers/user.mapper');
const languageMapper = require('../mappers/language.mapper');
const statsMapper = require('../mappers/stats.mapper');
const { getUserLanguages } = require('./userLanguage.service');
const { toPublicUser } = require('../models/user.model');
const { badRequest, notFound } = require('../utils/httpError');

function getStats() {
  return { totals: statsMapper.platformTotals(), languagePopularity: languageMapper.popularity(8) };
}

function searchUsers(filters, { page, pageSize, offset }) {
  const { rows, total } = userMapper.search(filters, { limit: pageSize, offset });
  const items = rows.map((row) => ({ ...toPublicUser(row), languages: getUserLanguages(row.id) }));
  return { items, total, page, pageSize };
}

function findUser(id) {
  const user = userMapper.findById(id);
  if (!user) throw notFound('User not found');
  return user;
}

/** Block/unblock, change role or display name. An admin cannot change their own role or status. */
function updateUser(adminId, id, changes) {
  findUser(id);
  if (id === adminId && (changes.role || changes.status)) {
    throw badRequest('You cannot change your own role or status');
  }
  const fields = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== null));
  if (Object.keys(fields).length === 0) throw badRequest('Provide at least one field to update');
  userMapper.updateFields(id, fields);
  // A role change revokes the user's existing tokens so the new role applies at once
  if (fields.role) userMapper.incrementTokenVersion(id);
  return toPublicUser(findUser(id));
}

function deleteUser(adminId, id) {
  findUser(id);
  if (id === adminId) throw badRequest('You cannot delete your own account');
  userMapper.deleteById(id);
}

module.exports = { getStats, searchUsers, updateUser, deleteUser };
