/**
 * Controller for /api/admin (statistics and user management).
 */
const adminService = require('../services/admin.service');
const { validate, parseId, requireAtLeastOneField } = require('../utils/validate');
const { parsePagination } = require('../utils/pagination');
const { badRequest } = require('../utils/httpError');
const { ok, noContent } = require('../utils/response');
const { ROLES, USER_STATUSES } = require('../utils/constants');

// GET /api/admin/stats
function stats(req, res) {
  ok(res, adminService.getStats());
}

// GET /api/admin/users?q=&role=&status=&page=&pageSize=
function listUsers(req, res) {
  const { role, status } = req.query;
  if (role && !ROLES.includes(role)) throw badRequest('Unknown role filter');
  if (status && !USER_STATUSES.includes(status)) throw badRequest('Unknown status filter');
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  ok(res, adminService.searchUsers({ q, role, status }, parsePagination(req.query, 10)));
}

// PUT /api/admin/users/:id
function updateUser(req, res) {
  const id = parseId(req.params.id);
  const data = validate(req.body, {
    role: { type: 'string', oneOf: ROLES },
    status: { type: 'string', oneOf: USER_STATUSES },
    displayName: { type: 'string', minLength: 2, maxLength: 50 },
  });
  requireAtLeastOneField(data);
  ok(res, { user: adminService.updateUser(req.user.id, id, data) });
}

// DELETE /api/admin/users/:id
function deleteUser(req, res) {
  adminService.deleteUser(req.user.id, parseId(req.params.id));
  noContent(res);
}

module.exports = { stats, listUsers, updateUser, deleteUser };
