/**
 * Global exception handling. Every error thrown in a controller, service or
 * mapper ends here and is turned into the unified body
 * { code, message, data } with the matching HTTP status code.
 * For validation errors data lists the invalid fields; otherwise it is null.
 */
const { HttpError } = require('../utils/httpError');
const CODES = require('../utils/errorCodes');

function sendError(res, status, code, message, data = null) {
  return res.status(status).json({ code, message, data });
}

function notFoundHandler(req, res) {
  return sendError(res, 404, CODES.ROUTE_NOT_FOUND, `Route ${req.method} ${req.originalUrl} not found`);
}

// eslint-disable-next-line no-unused-vars -- Express needs the 4-argument signature
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return sendError(res, err.status, err.code, err.message, err.details ?? null);
  }
  // Malformed JSON body sent by the client
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, CODES.INVALID_JSON, 'Request body is not valid JSON');
  }
  // Constraint violations that escaped the explicit checks in the services
  if (err.code && String(err.code).startsWith('SQLITE_CONSTRAINT')) {
    return sendError(res, 409, CODES.CONSTRAINT_VIOLATION, 'The operation violates a data constraint');
  }

  console.error(err);
  return sendError(res, 500, CODES.INTERNAL_ERROR, 'Internal server error');
}

module.exports = { notFoundHandler, errorHandler };
