/**
 * Authentication and role-based access control (RBAC) middleware.
 */
const userMapper = require('../mappers/user.mapper');
const { verifyToken } = require('../utils/token');
const { unauthorized, forbidden } = require('../utils/httpError');
const CODES = require('../utils/errorCodes');

/**
 * Requires a valid "Authorization: Bearer <token>" header.
 * The user is reloaded from the database so that blocked or deleted accounts
 * and logged-out tokens are rejected immediately. Sets req.user.
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  // The scheme name is case-insensitive in HTTP ("Bearer", "bearer"); extra spaces are ignored
  const [scheme, token] = header.trim().split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return next(unauthorized());
  }

  const payload = verifyToken(token);
  if (!payload) {
    return next(unauthorized('Invalid or expired token', CODES.INVALID_TOKEN));
  }

  const user = userMapper.findAuthById(payload.sub);

  if (!user || user.token_version !== payload.tv) {
    return next(unauthorized('Session is no longer valid, please log in again', CODES.INVALID_TOKEN));
  }
  if (user.status === 'blocked') {
    return next(forbidden('Your account has been blocked by an administrator', CODES.ACCOUNT_BLOCKED));
  }

  req.user = user;
  return next();
}

/** Allows the request only when req.user has one of the given roles. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(forbidden());
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
