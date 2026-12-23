/**
 * Report entity (table reports): a complaint about a user, reviewed by an administrator.
 */
function toReport(row) {
  return {
    id: row.id,
    reason: row.reason,
    details: row.details,
    status: row.status,
    adminNote: row.admin_note,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
    reporter: { id: row.reporter_id, displayName: row.reporter_name },
    reportedUser: { id: row.reported_user_id, displayName: row.reported_name, status: row.reported_status },
  };
}

module.exports = { toReport };
