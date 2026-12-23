/**
 * User reports: regular users create them, administrators review them.
 */
const reportMapper = require('../mappers/report.mapper');
const userMapper = require('../mappers/user.mapper');
const { toReport } = require('../models/report.model');
const { badRequest, notFound, conflict } = require('../utils/httpError');

function findReport(id) {
  const row = reportMapper.findDetailed(id);
  if (!row) throw notFound('Report not found');
  return toReport(row);
}

function createReport(reporterId, { reportedUserId, reason, details }) {
  if (reportedUserId === reporterId) throw badRequest('You cannot report yourself');
  const reported = userMapper.findById(reportedUserId);
  if (!reported || reported.role !== 'user') throw notFound('User not found');
  if (reportMapper.findOpenBetween(reporterId, reportedUserId)) {
    throw conflict('You already have an open report about this user');
  }
  return findReport(reportMapper.insert({ reporterId, reportedUserId, reason, details }));
}

function listReports(status) {
  return reportMapper.list(status).map(toReport);
}

function updateReport(id, { status, adminNote }) {
  findReport(id);
  if (status) reportMapper.updateStatus(id, status);
  if (adminNote !== undefined) reportMapper.updateNote(id, adminNote);
  return findReport(id);
}

function deleteReport(id) {
  findReport(id);
  reportMapper.deleteById(id);
}

module.exports = { createReport, listReports, updateReport, deleteReport };
