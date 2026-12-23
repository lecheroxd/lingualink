/**
 * Entry point: prepares the database (first run only) and starts the HTTP server.
 */
const app = require('./app');
const config = require('./config');
const { initDatabase, isDatabaseInitialized } = require('./db');

if (!isDatabaseInitialized()) {
  console.log('Database is empty: creating tables and loading demo data...');
  initDatabase({ withSeed: true });
}

app.listen(config.port, () => {
  console.log(`LinguaLink API listening on http://localhost:${config.port}/api`);
});
