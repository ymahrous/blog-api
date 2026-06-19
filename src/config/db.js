const { Pool } = require('pg');
require('dotenv').config();

// Prefer a single connection string if provided, otherwise build from parts.
// This makes the app work seamlessly with hosted Postgres providers
// (Render, Railway, Supabase, ElephantSQL, etc.) which usually give you a URL.
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.NODE_ENV === 'production'
          ? { rejectUnauthorized: false }
          : false,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'blogdb',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  // Prevents an unhandled idle-client error from crashing the whole process
  console.error('Unexpected error on idle PostgreSQL client', err);
});

const query = (text, params) => pool.query(text, params);

module.exports = { pool, query };
