/**
 * Controller for /api/connections (partner requests) and their messages.
 */
const connectionService = require('../services/connection.service');
const messageService = require('../services/message.service');
const { validate, parseId } = require('../utils/validate');
const { badRequest } = require('../utils/httpError');
const { ok, created, noContent } = require('../utils/response');
const { CONNECTION_STATUSES } = require('../utils/constants');
const { MESSAGE_MAX_LENGTH } = require('../models/message.model');

// GET /api/connections?status=&direction=sent|received
function list(req, res) {
  const { status, direction } = req.query;
  if (status && !CONNECTION_STATUSES.includes(status)) {
    throw badRequest(`status must be one of: ${CONNECTION_STATUSES.join(', ')}`);
  }
  if (direction && !['sent', 'received'].includes(direction)) throw badRequest('direction must be sent or received');
  ok(res, { connections: connectionService.listConnections(req.user.id, { status, direction }) });
}

// POST /api/connections
function send(req, res) {
  const data = validate(req.body, {
    receiverId: { required: true, type: 'integer', min: 1 },
    introMessage: { type: 'string', maxLength: 300 },
  });
  created(res, { connection: connectionService.sendRequest(req.user.id, data) });
}

// PUT /api/connections/:id
function respond(req, res) {
  const id = parseId(req.params.id);
  const data = validate(req.body, { status: { required: true, type: 'string', oneOf: ['accepted', 'declined'] } });
  ok(res, { connection: connectionService.respond(req.user.id, id, data.status) });
}

// DELETE /api/connections/:id
function remove(req, res) {
  connectionService.remove(req.user.id, parseId(req.params.id));
  noContent(res);
}

// GET /api/connections/:id/messages?afterId=
function listMessages(req, res) {
  const id = parseId(req.params.id);
  const rawAfterId = req.query.afterId;
  if (rawAfterId !== undefined &&
      (typeof rawAfterId !== 'string' || !/^\d+$/.test(rawAfterId) || !Number.isSafeInteger(Number(rawAfterId)))) {
    throw badRequest('afterId must be a non-negative integer');
  }
  const afterId = rawAfterId === undefined ? 0 : Number(rawAfterId);
  ok(res, { messages: messageService.listMessages(req.user.id, id, afterId) });
}

// POST /api/connections/:id/messages
function sendMessage(req, res) {
  const id = parseId(req.params.id);
  const data = validate(req.body, { content: { required: true, type: 'string', maxLength: MESSAGE_MAX_LENGTH } });
  created(res, { message: messageService.sendMessage(req.user.id, id, data.content) });
}

module.exports = { list, send, respond, remove, listMessages, sendMessage };
