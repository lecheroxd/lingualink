/**
 * Business codes carried in every response body ({ code, message, data }).
 * 0 means success. An error code starts with its HTTP status (40401 -> 404),
 * so the client can tell apart two errors that share one status code,
 * e.g. 40101 "not logged in" from 40103 "wrong password".
 */
module.exports = {
  OK: 0,
  VALIDATION_FAILED: 40001, // one or more fields are invalid (data lists the fields)
  BAD_REQUEST: 40002, // a business rule refused the request
  INVALID_JSON: 40003, // the body is not valid JSON
  AUTH_REQUIRED: 40101, // no token sent
  INVALID_TOKEN: 40102, // token invalid, expired or revoked by logout
  INVALID_CREDENTIALS: 40103, // wrong email or password
  FORBIDDEN: 40301, // logged in, but no permission
  ACCOUNT_BLOCKED: 40302, // account blocked by an administrator
  NOT_FOUND: 40401, // the resource does not exist
  ROUTE_NOT_FOUND: 40402, // the URL does not exist
  CONFLICT: 40901, // duplicate or state conflict
  CONSTRAINT_VIOLATION: 40902, // a database constraint refused the change
  TOO_MANY_LOGIN_ATTEMPTS: 42901, // too many wrong passwords, wait before trying again
  INTERNAL_ERROR: 50001,
};
