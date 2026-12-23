/**
 * Error type carrying an HTTP status code and a business code. Thrown by the
 * controller and service layers and converted into the unified JSON body
 * { code, message, data } by the global error handler.
 */
const CODES = require('./errorCodes');

const DEFAULT_CODES = {
  400: CODES.BAD_REQUEST,
  401: CODES.AUTH_REQUIRED,
  403: CODES.FORBIDDEN,
  404: CODES.NOT_FOUND,
  409: CODES.CONFLICT,
};

class HttpError extends Error {
  constructor(status, message, details, code) {
    super(message);
    this.status = status;
    this.details = details;
    this.code = code || DEFAULT_CODES[status] || CODES.INTERNAL_ERROR;
  }
}

const badRequest = (message, details, code) => new HttpError(400, message, details, code);
const unauthorized = (message = 'Authentication required', code) => new HttpError(401, message, undefined, code);
const forbidden = (message = 'You do not have permission to perform this action', code) =>
  new HttpError(403, message, undefined, code);
const notFound = (message = 'Resource not found') => new HttpError(404, message);
const conflict = (message) => new HttpError(409, message);
const tooManyRequests = (message, code) => new HttpError(429, message, undefined, code);

module.exports = { HttpError, badRequest, unauthorized, forbidden, notFound, conflict, tooManyRequests };
