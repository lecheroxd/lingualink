/**
 * Controller for /api/auth: reads and validates the request, calls the service,
 * and sends the unified response.
 */
const authService = require('../services/auth.service');
const { validate } = require('../utils/validate');
const { ok, created } = require('../utils/response');
const { EMAIL_PATTERN, PASSWORD_PATTERN, CEFR_LEVELS } = require('../utils/constants');

const registerRules = {
  email: { required: true, type: 'string', maxLength: 100, pattern: EMAIL_PATTERN, patternMessage: 'email is not a valid email address' },
  password: {
    required: true, type: 'string', pattern: PASSWORD_PATTERN,
    patternMessage: 'password must have 8 to 64 characters, including at least one letter and one digit',
  },
  displayName: { required: true, type: 'string', minLength: 2, maxLength: 50 },
  country: { type: 'string', maxLength: 60 },
  nativeLanguageId: { required: true, type: 'integer', min: 1 },
  learningLanguageId: { required: true, type: 'integer', min: 1 },
  learningLevel: { required: true, type: 'string', oneOf: CEFR_LEVELS },
};

const loginRules = {
  email: { required: true, type: 'string' },
  password: { required: true, type: 'string' },
};

// POST /api/auth/register
async function register(req, res) {
  created(res, await authService.register(validate(req.body, registerRules)));
}

// POST /api/auth/login
async function login(req, res) {
  const data = validate(req.body, loginRules);
  ok(res, await authService.login(data.email, data.password));
}

// POST /api/auth/logout
function logout(req, res) {
  authService.logout(req.user.id);
  ok(res, null, 'Logged out successfully');
}

// GET /api/auth/me
function me(req, res) {
  ok(res, { user: authService.getProfile(req.user.id) });
}

module.exports = { register, login, logout, me, registerRules };
