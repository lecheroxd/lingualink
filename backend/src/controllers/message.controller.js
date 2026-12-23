/**
 * Controller for /api/messages/:id (edit or delete an own message).
 */
const messageService = require('../services/message.service');
const { validate, parseId } = require('../utils/validate');
const { ok, noContent } = require('../utils/response');
const { MESSAGE_MAX_LENGTH } = require('../models/message.model');

// PUT /api/messages/:id
function edit(req, res) {
  const id = parseId(req.params.id);
  const data = validate(req.body, { content: { required: true, type: 'string', maxLength: MESSAGE_MAX_LENGTH } });
  ok(res, { message: messageService.editMessage(req.user.id, id, data.content) });
}

// DELETE /api/messages/:id
function remove(req, res) {
  messageService.deleteMessage(req.user.id, parseId(req.params.id));
  noContent(res);
}

module.exports = { edit, remove };
