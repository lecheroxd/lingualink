/**
 * Business rules for chat messages between accepted partners.
 */
const messageMapper = require('../mappers/message.mapper');
const connectionMapper = require('../mappers/connection.mapper');
const { findChatConnection } = require('./connection.service');
const { toMessage } = require('../models/message.model');
const { forbidden, notFound } = require('../utils/httpError');

/** Check membership before reading history; listing also marks received messages as read. */
function listMessages(userId, connectionId, afterId) {
  findChatConnection(connectionId, userId);
  messageMapper.markRead(connectionId, userId);
  return messageMapper.listAfter(connectionId, afterId).map(toMessage);
}

/** Only partners in an accepted connection may send; a new message updates chat ordering. */
function sendMessage(userId, connectionId, content) {
  findChatConnection(connectionId, userId);
  const id = messageMapper.insert(connectionId, userId, content);
  connectionMapper.touch(connectionId);
  return toMessage(messageMapper.findById(id));
}

/** Only the sender may change a message, and only inside an accepted connection. */
function findOwnMessage(messageId, userId) {
  const message = messageMapper.findById(messageId);
  if (!message) throw notFound('Message not found');
  if (message.sender_id !== userId) throw forbidden('You can only change your own messages');
  findChatConnection(message.connection_id, userId);
  return message;
}

function editMessage(userId, id, content) {
  // Reuse the ownership and connection checks before changing stored content.
  findOwnMessage(id, userId);
  messageMapper.updateContent(id, content);
  return toMessage(messageMapper.findById(id));
}

function deleteMessage(userId, id) {
  // Apply the same authorization rule to deletion as to editing.
  findOwnMessage(id, userId);
  messageMapper.deleteById(id);
}

module.exports = { listMessages, sendMessage, editMessage, deleteMessage };
