/**
 * SQLite connection (better-sqlite3, synchronous API) and schema helpers.
 */
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');

// The SQL scripts live in the shared /database folder at the project root
const SQL_DIR = path.resolve(__dirname, '../../../database');

let connection = null;

/** Returns the single shared database connection, opening it on first use. */
function getDb() {
  if (!connection) {
    if (config.dbFile !== ':memory:') {
      fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
    }
    connection = new Database(config.dbFile);
    connection.pragma('foreign_keys = ON'); // SQLite does not enforce FKs unless asked
  }
  return connection;
}

/** Runs fn inside one database transaction: every change is kept, or none. */
function transaction(fn) {
  return getDb().transaction(fn)();
}

function runSqlFile(fileName) {
  const sql = fs.readFileSync(path.join(SQL_DIR, fileName), 'utf8');
  getDb().exec(sql);
}

/** Creates all tables (dropping old ones) and optionally loads the demo data. */
function initDatabase({ withSeed = true } = {}) {
  runSqlFile('schema.sql');
  if (withSeed) {
    runSqlFile('seed.sql');
  }
}

function isDatabaseInitialized() {
  const row = getDb()
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get();
  return Boolean(row);
}

module.exports = { getDb, transaction, initDatabase, isDatabaseInitialized };
