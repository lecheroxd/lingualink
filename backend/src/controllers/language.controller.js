/**
 * Controller for /api/languages (catalogue).
 */
const languageService = require('../services/language.service');
const { validate, parseId, requireAtLeastOneField } = require('../utils/validate');
const { ok, created, noContent } = require('../utils/response');
const { badRequest } = require('../utils/httpError');
const { VALIDATION_FAILED } = require('../utils/errorCodes');

// A keyword longer than the longest possible name can never match anything
const MAX_KEYWORD_LENGTH = 50;
const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/;
// At least one letter in any alphabet (\p{L}), so "Español" or "中文" are fine
// but names such as "123" or "--" are refused
const LANGUAGE_NAME_PATTERN = /\p{L}/u;
const languageRules = (required) => ({
  code: { required, type: 'string', maxLength: 10, pattern: LANGUAGE_CODE_PATTERN, patternMessage: 'code must be an ISO code such as "en" or "pt-BR"' },
  name: {
    required, type: 'string', minLength: 2, maxLength: 50,
    pattern: LANGUAGE_NAME_PATTERN, patternMessage: 'name must contain at least one letter',
  },
});

// GET /api/languages?q=
function list(req, res) {
  const keyword = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (keyword.length > MAX_KEYWORD_LENGTH) {
    throw badRequest('Validation failed', { q: `q must contain at most ${MAX_KEYWORD_LENGTH} characters` }, VALIDATION_FAILED);
  }
  ok(res, { languages: languageService.listLanguages(keyword) });
}

// POST /api/languages (admin)
function create(req, res) {
  created(res, { language: languageService.createLanguage(validate(req.body, languageRules(true))) });
}

// PUT /api/languages/:id (admin)
function update(req, res) {
  const id = parseId(req.params.id);
  const data = validate(req.body, languageRules(false));
  requireAtLeastOneField(data);
  ok(res, { language: languageService.updateLanguage(id, data) });
}

// DELETE /api/languages/:id (admin)
function remove(req, res) {
  languageService.deleteLanguage(parseId(req.params.id));
  noContent(res);
}

module.exports = { list, create, update, remove };
