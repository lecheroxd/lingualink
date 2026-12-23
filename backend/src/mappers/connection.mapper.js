/**
 * Data access for the connections table (partner requests).
 */
const { getDb } = require('../db');

// One row per connection, seen from @userId, with partner details and chat summary
const LIST_SQL = `
  SELECT c.*,
         p.display_name AS partner_name,
         p.country      AS partner_country,
         (SELECT GROUP_CONCAT(l.name) FROM user_languages ul JOIN languages l ON l.id = ul.language_id
           WHERE ul.user_id = p.id AND ul.type = 'native')   AS partner_native,
         (SELECT GROUP_CONCAT(l.name) FROM user_languages ul JOIN languages l ON l.id = ul.language_id
           WHERE ul.user_id = p.id AND ul.type = 'learning') AS partner_learning,
         (SELECT m.content    FROM messages m WHERE m.connection_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message_content,
         (SELECT m.created_at FROM messages m WHERE m.connection_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message_at,
         (SELECT COUNT(*) FROM messages m
           WHERE m.connection_id = c.id AND m.sender_id <> @userId AND m.read_at IS NULL) AS unread_count
    FROM connections c
    JOIN users p ON p.id = CASE WHEN c.requester_id = @userId THEN c.receiver_id ELSE c.requester_id END
   WHERE (c.requester_id = @userId OR c.receiver_id = @userId)`;

/** @param {{status?: string, direction?: 'sent'|'received'}} filters */
function listForUser(userId, { status, direction } = {}) {
  let sql = LIST_SQL;
  const params = { userId };
  if (status) {
    sql += ' AND c.status = @status';
    params.status = status;
  }
  if (direction === 'sent') sql += ' AND c.requester_id = @userId';
  if (direction === 'received') sql += ' AND c.receiver_id = @userId';
  sql += ' ORDER BY COALESCE(last_message_at, c.updated_at) DESC';
  return getDb().prepare(sql).all(params);
}

function findDetailed(userId, id) {
  return getDb().prepare(`${LIST_SQL} AND c.id = @id`).get({ userId, id });
}

function findById(id) {
  return getDb().prepare('SELECT * FROM connections WHERE id = ?').get(id);
}

/** The connection between two users, in either direction. */
function findBetween(userA, userB) {
  return getDb()
    .prepare(`SELECT id, status FROM connections
               WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)`)
    .get(userA, userB, userB, userA);
}

function findAllForUser(userId) {
  return getDb()
    .prepare('SELECT id, requester_id, receiver_id, status FROM connections WHERE requester_id = ? OR receiver_id = ?')
    .all(userId, userId);
}

function insert(requesterId, receiverId, introMessage) {
  const result = getDb()
    .prepare('INSERT INTO connections (requester_id, receiver_id, intro_message) VALUES (?, ?, ?)')
    .run(requesterId, receiverId, introMessage ?? null);
  return Number(result.lastInsertRowid);
}

function updateStatus(id, status) {
  getDb().prepare('UPDATE connections SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id);
}

/** Moves the conversation to the top of the list after a new message. */
function touch(id) {
  getDb().prepare('UPDATE connections SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
}

/** ON DELETE CASCADE also removes the messages of the connection. */
function deleteById(id) {
  getDb().prepare('DELETE FROM connections WHERE id = ?').run(id);
}

/** Counters shown on the user dashboard. */
function countForDashboard(userId) {
  const db = getDb();
  const count = (sql, ...params) => db.prepare(sql).get(...params).total;
  return {
    partners: count(
      "SELECT COUNT(*) AS total FROM connections WHERE status = 'accepted' AND (requester_id = ? OR receiver_id = ?)", userId, userId),
    pendingReceived: count(
      "SELECT COUNT(*) AS total FROM connections WHERE status = 'pending' AND receiver_id = ?", userId),
    pendingSent: count(
      "SELECT COUNT(*) AS total FROM connections WHERE status = 'pending' AND requester_id = ?", userId),
  };
}

module.exports = {
  listForUser, findDetailed, findById, findBetween, findAllForUser, insert, updateStatus, touch, deleteById,
  countForDashboard,
};
