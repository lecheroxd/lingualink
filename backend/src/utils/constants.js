/**
 * Allowed values shared by validation and business logic.
 * They mirror the CHECK constraints in database/schema.sql.
 */
module.exports = {
  ROLES: ['user', 'admin'],
  USER_STATUSES: ['active', 'blocked'],
  LANGUAGE_TYPES: ['native', 'learning'],
  CEFR_LEVELS: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  NATIVE_LEVEL: 'NATIVE',
  CONNECTION_STATUSES: ['pending', 'accepted', 'declined'],
  REPORT_REASONS: ['spam', 'harassment', 'inappropriate', 'fake_profile', 'other'],
  REPORT_STATUSES: ['open', 'resolved', 'dismissed'],
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  // at least 8 characters with one letter and one digit
  PASSWORD_PATTERN: /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/,
};
