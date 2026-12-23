/**
 * Data access for the messages table.
 */
const { getDb } = require('../db');

function findById(id) {
  return getDb().prepare('SELECT * FROM messages WHERE id = ?').get(id);
}

/** Messages of a connection with id > afterId, oldest first (used for polling). */
function listAfter(connectionId, afterId, limit = 200) {
  return getDb()
    .prepare('SELECT * FROM messages WHERE connection_id = ? AND id > ? ORDER BY id ASC LIMIT ?')
    .all(connectionId, afterId, limit);
}

/** Marks as read every message of the connection that the reader did not send. */
function markRead(connectionId, readerId) {
  getDb()
    .prepare(`UPDATE messages SET read_at = CURRENT_TIMESTAMP
               WHERE connection_id = ? AND sender_id <> ? AND read_at IS NULL`)
    .run(connectionId, readerId);
}

function insert(connectionId, senderId, content) {
  const result = getDb()
    .prepare('INSERT INTO messages (connection_id, sender_id, content) VALUES (?, ?, ?)')
    .run(connectionId, senderId, content);
  return Number(result.lastInsertRowid);
}

function updateContent(id, content) {
  getDb().prepare('UPDATE messages SET content = ?, is_edited = 1 WHERE id = ?').run(content, id);
}

function deleteById(id) {
  getDb().prepare('DELETE FROM messages WHERE id = ?').run(id);
}

/** Unread messages received by userId in accepted connections. */
function countUnreadForUser(userId) {
  return getDb()
    .prepare(`SELECT COUNT(*) AS total FROM messages m
                JOIN connections c ON c.id = m.connection_id
               WHERE m.read_at IS NULL AND m.sender_id <> ? AND c.status = 'accepted'
                 AND (c.requester_id = ? OR c.receiver_id = ?)`)
    .get(userId, userId, userId).total;
}

module.exports = { findById, listAfter, markRead, insert, updateContent, deleteById, countUnreadForUser };
