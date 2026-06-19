const { query } = require('../config/db');

/**
 * User model - thin data-access layer around the `users` table.
 * Kept ORM-free on purpose so the SQL is explicit and easy to audit,
 * but every function returns plain JS objects so controllers never
 * touch raw `pg` result shapes.
 */

const PUBLIC_FIELDS = 'id, name, email, created_at';

async function createUser({ name, email, hashedPassword }) {
  const result = await query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     RETURNING ${PUBLIC_FIELDS}`,
    [name, email, hashedPassword]
  );
  return result.rows[0];
}

async function findUserByEmail(email) {
  const result = await query(`SELECT * FROM users WHERE email = $1`, [email]);
  return result.rows[0] || null;
}

async function findUserById(id) {
  const result = await query(
    `SELECT ${PUBLIC_FIELDS} FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
};
