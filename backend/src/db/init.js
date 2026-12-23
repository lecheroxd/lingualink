/**
 * Command line script: "npm run db:init"
 * Recreates the database from database/schema.sql and loads database/seed.sql.
 * Use "npm run db:init -- --no-seed" to create empty tables only.
 */
const { initDatabase } = require('./index');
const config = require('../config');

const withSeed = !process.argv.includes('--no-seed');
initDatabase({ withSeed });
console.log(`Database initialised at ${config.dbFile} (${withSeed ? 'with' : 'without'} demo data).`);
