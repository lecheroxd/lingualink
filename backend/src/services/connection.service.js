/**
 * Business rules for partner requests: send, accept/decline, cancel/remove.
 *
 * Life of a connection (one row in the connections table):
 *
 *   A sends a request ──> pending ──(B accepts)──> accepted  (they can chat)
 *                            │
 *                            └────(B declines)──> declined
 *
 * - Only B (the receiver) can accept or decline, and only while it is pending.
 * - There is never more than one row between two users, so a new request is
 *   refused while any row exists, whatever its status.
 * - Deleting the row is used for three actions in the interface:
 *   A cancels a pending request, A removes a declined request, or either
 *   member removes an accepted partner. After that, a new request is possible.
 */
const connectionMapper = require('../mappers/connection.mapper');
const userMapper = require('../mappers/user.mapper');
const { toConnection } = require('../models/connection.model');
const { badRequest, forbidden, notFound, conflict } = require('../utils/httpError');

/** Loads a connection and checks that the user is one of its two members. */
function findOwnConnection(connectionId, userId) {
  const connection = connectionMapper.findById(connectionId);
  if (!connection) throw notFound('Connection not found');
  if (connection.requester_id !== userId && connection.receiver_id !== userId) {
    throw forbidden('You are not part of this connection');
  }
  return connection;
}

/** Messages can only be exchanged inside an accepted connection. */
function findChatConnection(connectionId, userId) {
  const connection = findOwnConnection(connectionId, userId);
  if (connection.status !== 'accepted') throw forbidden('Messages are available only between accepted partners');
  return connection;
}

function detailed(userId, id) {
  return toConnection(connectionMapper.findDetailed(userId, id), userId);
}

function listConnections(userId, filters) {
  return connectionMapper.listForUser(userId, filters).map((row) => toConnection(row, userId));
}

/**
 * Sends a partner request from userId to receiverId.
 * Administrators and blocked accounts get the same "User not found" answer as
 * an id that does not exist: this way the API does not reveal which accounts
 * are blocked or which ones are administrators.
 */
function sendRequest(userId, { receiverId, introMessage }) {
  if (receiverId === userId) throw badRequest('You cannot send a request to yourself');
  const receiver = userMapper.findById(receiverId);
  if (!receiver || receiver.role !== 'user' || receiver.status !== 'active') {
    throw notFound('User not found');
  }
  const existing = connectionMapper.findBetween(userId, receiverId);
  if (existing) throw conflict(`A connection with this user already exists (status: ${existing.status})`);

  return detailed(userId, connectionMapper.insert(userId, receiverId, introMessage));
}

/** Only the receiver can answer, and only while the request is pending. */
function respond(userId, id, status) {
  const connection = findOwnConnection(id, userId);
  if (connection.receiver_id !== userId) throw forbidden('Only the receiver can answer this request');
  if (connection.status !== 'pending') throw conflict('This request has already been answered');
  connectionMapper.updateStatus(id, status);
  return detailed(userId, id);
}

function remove(userId, id) {
  findOwnConnection(id, userId);
  connectionMapper.deleteById(id);
}

module.exports = { listConnections, sendRequest, respond, remove, findChatConnection };
