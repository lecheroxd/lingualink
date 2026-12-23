/**
 * Data access for the reports table.
 */
const { getDb } = require('../db');

const SELECT_REPORT = `
  SELECT r.*, reporter.display_name AS reporter_name, reported.display_name AS reported_name,
         reported.status AS reported_status
    FROM reports r
    JOIN users reporter ON reporter.id = r.reporter_id
    JOIN users reported ON reported.id = r.reported_user_id`;

function findDetailed(id) {
  return getDb().prepare(`${SELECT_REPORT} WHERE r.id = ?`).get(id);
}

/** All reports, or only those with the given status; open reports first. */
function list(status) {
  const db = getDb();
  if (status) {
    return db.prepare(`${SELECT_REPORT} WHERE r.status = ? ORDER BY r.created_at DESC`).all(status);
  }
  return db.prepare(`${SELECT_REPORT} ORDER BY r.status = 'open' DESC, r.created_at DESC`).all();
}

function findOpenBetween(reporterId, reportedUserId) {
  return getDb()
    .prepare("SELECT id FROM reports WHERE reporter_id = ? AND reported_user_id = ? AND status = 'open'")
    .get(reporterId, reportedUserId);
}

function insert({ reporterId, reportedUserId, reason, details }) {
  const result = getDb()
    .prepare('INSERT INTO reports (reporter_id, reported_user_id, reason, details) VALUES (?, ?, ?, ?)')
    .run(reporterId, reportedUserId, reason, details ?? null);
  return Number(result.lastInsertRowid);
}

/** resolved_at is set when a report is closed and cleared when it is reopened. */
function updateStatus(id, status) {
  getDb()
    .prepare(`UPDATE reports SET status = ?,
                resolved_at = CASE WHEN ? = 'open' THEN NULL ELSE CURRENT_TIMESTAMP END
              WHERE id = ?`)
    .run(status, status, id);
}

function updateNote(id, adminNote) {
  getDb().prepare('UPDATE reports SET admin_note = ? WHERE id = ?').run(adminNote, id);
}

function deleteById(id) {
  getDb().prepare('DELETE FROM reports WHERE id = ?').run(id);
}

module.exports = { findDetailed, list, findOpenBetween, insert, updateStatus, updateNote, deleteById };
