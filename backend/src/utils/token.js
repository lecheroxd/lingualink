/**
 * JWT helpers. The payload carries the user id, role and token version.
 * Increasing users.token_version (on logout) makes every older token invalid.
 *
 * Life of a login token:
 * 1. POST /api/auth/login checks the password, then signToken() creates a JWT
 *    { sub: user id, role, tv: token_version }, signed with JWT_SECRET (HS256),
 *    valid for JWT_EXPIRES_IN (2 hours by default).
 * 2. The frontend stores it in localStorage and sends it in every request:
 *    "Authorization: Bearer <token>" (frontend/src/api/client.js).
 * 3. middleware/auth.js calls verifyToken(): a changed payload, another secret,
 *    another algorithm or an expired token gives null -> 401 (code 40102).
 * 4. The token is stateless, so the server keeps no session list. To log out,
 *    users.token_version is increased: the old token still has the old "tv",
 *    so authenticate() refuses it although its signature is valid.
 */
const jwt = require('jsonwebtoken');
const config = require('../config');

// Only this algorithm is accepted, so a token cannot choose a weaker one (e.g. "none")
const ALGORITHM = 'HS256';

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, tv: user.token_version },
    config.jwtSecret,
    { algorithm: ALGORITHM, expiresIn: config.jwtExpiresIn }
  );
}

/** Returns the decoded payload, or null when the token is invalid or expired. */
function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: [ALGORITHM] });
  } catch {
    return null;
  }
}

module.exports = { signToken, verifyToken, ALGORITHM };
