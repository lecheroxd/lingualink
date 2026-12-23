/**
 * JWT helpers. The payload carries the user id, role and token version.
 * Increasing users.token_version (on logout) makes every older token invalid.
 */
const jwt = require('jsonwebtoken');
const config = require('../config');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, tv: user.token_version },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

/** Returns the decoded payload, or null when the token is invalid or expired. */
function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
}

module.exports = { signToken, verifyToken };
