/**
 * Unified success responses: every JSON body has the shape { code, message, data }.
 * DELETE requests answer 204 No Content without a body.
 */
const { OK } = require('./errorCodes');

function ok(res, data = null, message = 'ok') {
  return res.status(200).json({ code: OK, message, data });
}

function created(res, data) {
  return res.status(201).json({ code: OK, message: 'created', data });
}

function noContent(res) {
  return res.status(204).end();
}

module.exports = { ok, created, noContent };
