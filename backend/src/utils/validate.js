/**
 * Minimal request-body validator.
 *
 * rules example:
 *   { email: { required: true, type: 'string', maxLength: 100, pattern: EMAIL_PATTERN } }
 *
 * Returns a new object containing only the declared fields (strings are trimmed).
 * Throws a 400 HttpError listing every invalid field.
 */
const { badRequest } = require('./httpError');
const { VALIDATION_FAILED } = require('./errorCodes');

function checkField(name, value, rule) {
  if (rule.type === 'string') {
    if (typeof value !== 'string') return `${name} must be a string`;
    if (rule.minLength && value.length < rule.minLength) return `${name} must contain at least ${rule.minLength} characters`;
    if (rule.maxLength && value.length > rule.maxLength) return `${name} must contain at most ${rule.maxLength} characters`;
    if (rule.pattern && !rule.pattern.test(value)) return rule.patternMessage || `${name} has an invalid format`;
  }
  if (rule.type === 'integer') {
    if (!Number.isInteger(value)) return `${name} must be an integer`;
    if (rule.min !== undefined && value < rule.min) return `${name} must be at least ${rule.min}`;
  }
  if (rule.type === 'boolean' && typeof value !== 'boolean') return `${name} must be true or false`;
  if (rule.oneOf && !rule.oneOf.includes(value)) return `${name} must be one of: ${rule.oneOf.join(', ')}`;
  return null;
}

function validate(body, rules) {
  const input = body || {};
  const cleaned = {};
  const errors = {};

  for (const [name, rule] of Object.entries(rules)) {
    let value = input[name];
    if (typeof value === 'string') value = value.trim();

    const isEmpty = value === undefined || value === null || value === '';
    if (isEmpty) {
      if (rule.required) {
        errors[name] = `${name} is required`;
      } else if (value === '' || value === null) {
        cleaned[name] = null; // explicit empty value clears an optional field
      }
      continue;
    }

    const error = checkField(name, value, rule);
    if (error) {
      errors[name] = error;
    } else {
      cleaned[name] = value;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw badRequest('Validation failed', errors, VALIDATION_FAILED);
  }
  return cleaned;
}

/** Parses a positive integer route parameter such as :id. */
function parseId(value, name = 'id') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest(`${name} must be a positive integer`, undefined, VALIDATION_FAILED);
  }
  return id;
}

/** Throws 400 when an update request contains no field to change. */
function requireAtLeastOneField(cleaned) {
  if (Object.keys(cleaned).length === 0) {
    throw badRequest('Provide at least one field to update', undefined, VALIDATION_FAILED);
  }
}

module.exports = { validate, parseId, requireAtLeastOneField };
