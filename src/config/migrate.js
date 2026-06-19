/**
 * Simple migration runner: reads schema.sql and executes it against
 * the configured database. Run with: npm run migrate
 */
const fs = require('fs');
const path = require('path');
const { pool } = require('./db');

async function migrate() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  try {
    console.log('Running migrations...');
    await pool.query(sql);
    console.log('Migrations completed successfully. Tables: users, posts');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();
