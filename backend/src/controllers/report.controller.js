/**
 * Controller for /api/reports (users) and /api/admin/reports (administrators).
 */
const reportService = require('../services/report.service');
const { validate, parseId, requireAtLeastOneField } = require('../utils/validate');
const { badRequest } = require('../utils/httpError');
const { ok, created, noContent } = require('../utils/response');
const { REPORT_REASONS, REPORT_STATUSES } = require('../utils/constants');

// POST /api/reports
function create(req, res) {
  const data = validate(req.body, {
    reportedUserId: { required: true, type: 'integer', min: 1 },
    reason: { required: true, type: 'string', oneOf: REPORT_REASONS },
    details: { type: 'string', maxLength: 500 },
  });
  created(res, { report: reportService.createReport(req.user.id, data) });
}

// GET /api/admin/reports?status=
function list(req, res) {
  const { status } = req.query;
  if (status && !REPORT_STATUSES.includes(status)) throw badRequest('Unknown status filter');
  ok(res, { reports: reportService.listReports(status) });
}

// PUT /api/admin/reports/:id
function update(req, res) {
  const id = parseId(req.params.id);
  const data = validate(req.body, {
    status: { type: 'string', oneOf: REPORT_STATUSES },
    adminNote: { type: 'string', maxLength: 500 },
  });
  requireAtLeastOneField(data);
  ok(res, { report: reportService.updateReport(id, data) });
}

// DELETE /api/admin/reports/:id
function remove(req, res) {
  reportService.deleteReport(parseId(req.params.id));
  noContent(res);
}

module.exports = { create, list, update, remove };
