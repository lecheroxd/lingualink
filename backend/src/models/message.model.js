/**
 * Message entity (table messages): one chat message inside a connection.
 */
const MESSAGE_MAX_LENGTH = 1000;

function toMessage(row) {
  return {
    id: row.id,
    connectionId: row.connection_id,
    senderId: row.sender_id,
    content: row.content,
    isEdited: row.is_edited === 1,
    createdAt: row.created_at,
    readAt: row.read_at,
  };
}

module.exports = { toMessage, MESSAGE_MAX_LENGTH };
