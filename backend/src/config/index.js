/**
 * Central configuration, read once from environment variables (.env file).
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const isProduction = process.env.NODE_ENV === 'production';

if (!process.env.JWT_SECRET) {
  if (isProduction) {
    throw new Error('JWT_SECRET must be set in production.');
  }
  console.warn('[config] JWT_SECRET is not set. Using an insecure development secret.');
}

const dbFile = process.env.DB_FILE || 'data/lingualink.db';

module.exports = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  // ":memory:" is used by the automated tests; other values are resolved from the backend folder
  dbFile: dbFile === ':memory:' ? dbFile : path.resolve(__dirname, '../..', dbFile),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  bcryptRounds: 10,
};
