/**
 * Connection entity (table connections): a partner request between two users,
 * returned from the point of view of the current user.
 */
function toConnection(row, userId) {
  const isRequester = row.requester_id === userId;
  return {
    id: row.id,
    status: row.status,
    direction: isRequester ? 'sent' : 'received',
    introMessage: row.intro_message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    partner: {
      id: isRequester ? row.receiver_id : row.requester_id,
      displayName: row.partner_name,
      country: row.partner_country,
      nativeLanguages: row.partner_native ? row.partner_native.split(',') : [],
      learningLanguages: row.partner_learning ? row.partner_learning.split(',') : [],
    },
    lastMessage: row.last_message_content
      ? { content: row.last_message_content, createdAt: row.last_message_at }
      : null,
    unreadCount: row.unread_count || 0,
  };
}

module.exports = { toConnection };
