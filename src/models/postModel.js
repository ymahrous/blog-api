const { query } = require('../config/db');

/**
 * Post model - thin data-access layer around the `posts` table.
 * Joins to `users` so list/detail responses can include the author's
 * public info without N+1 queries from the controller layer.
 */

const SELECT_WITH_AUTHOR = `
  SELECT
    p.id,
    p.title,
    p.content,
    p.author_id,
    p.created_at,
    p.updated_at,
    u.name AS author_name,
    u.email AS author_email
  FROM posts p
  JOIN users u ON u.id = p.author_id
`;

async function createPost({ title, content, authorId }) {
  const result = await query(
    `INSERT INTO posts (title, content, author_id)
     VALUES ($1, $2, $3)
     RETURNING id, title, content, author_id, created_at, updated_at`,
    [title, content, authorId]
  );
  return result.rows[0];
}

async function getAllPosts({ limit = 20, offset = 0 } = {}) {
  const result = await query(
    `${SELECT_WITH_AUTHOR} ORDER BY p.created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return result.rows;
}

async function countPosts() {
  const result = await query(`SELECT COUNT(*)::int AS count FROM posts`);
  return result.rows[0].count;
}

async function getPostById(id) {
  const result = await query(`${SELECT_WITH_AUTHOR} WHERE p.id = $1`, [id]);
  return result.rows[0] || null;
}

async function updatePost(id, { title, content }) {
  const result = await query(
    `UPDATE posts
     SET title = $1, content = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING id, title, content, author_id, created_at, updated_at`,
    [title, content, id]
  );
  return result.rows[0] || null;
}

async function deletePost(id) {
  const result = await query(`DELETE FROM posts WHERE id = $1 RETURNING id`, [
    id,
  ]);
  return result.rows[0] || null;
}

module.exports = {
  createPost,
  getAllPosts,
  countPosts,
  getPostById,
  updatePost,
  deletePost,
};
