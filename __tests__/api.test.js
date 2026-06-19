/**
 * Integration tests against a real (test) PostgreSQL database.
 * Requires the same env vars as the app itself (.env), pointed at a
 * database where it's safe to create/drop the users & posts tables.
 *
 * Run with: npm test
 */
require('dotenv').config();
const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');

const uniqueEmail = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;

beforeAll(async () => {
  // Ensure tables exist (idempotent — mirrors npm run migrate)
  const fs = require('fs');
  const path = require('path');
  const sql = fs.readFileSync(path.join(__dirname, '..', 'src', 'config', 'schema.sql'), 'utf8');
  await pool.query(sql);
});

afterAll(async () => {
  await pool.end();
});

describe('Auth', () => {
  const email = uniqueEmail('jane');
  const password = 'SuperSecret123';

  test('registers a new user and returns a token', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Jane Doe', email, password });

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(email);
    expect(res.body.data.user.password).toBeUndefined();
    expect(typeof res.body.data.token).toBe('string');
  });

  test('rejects duplicate email registration', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Jane Clone', email, password });

    expect(res.status).toBe(409);
  });

  test('rejects invalid email format', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Bad', email: 'not-an-email', password });

    expect(res.status).toBe(400);
  });

  test('rejects short password', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Short', email: uniqueEmail('short'), password: '123' });

    expect(res.status).toBe(400);
  });

  test('logs in with correct credentials', async () => {
    const res = await request(app).post('/auth/login').send({ email, password });

    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe('string');
  });

  test('rejects login with wrong password', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email, password: 'WrongPassword1' });

    expect(res.status).toBe(401);
  });
});

describe('Posts', () => {
  let janeToken;
  let bobToken;
  let postId;

  beforeAll(async () => {
    const jane = await request(app)
      .post('/auth/register')
      .send({ name: 'Jane Poster', email: uniqueEmail('janep'), password: 'SuperSecret123' });
    janeToken = jane.body.data.token;

    const bob = await request(app)
      .post('/auth/register')
      .send({ name: 'Bob Poster', email: uniqueEmail('bobp'), password: 'SuperSecret123' });
    bobToken = bob.body.data.token;
  });

  test('rejects post creation without a token', async () => {
    const res = await request(app)
      .post('/posts')
      .send({ title: 'No Auth', content: 'Should fail' });

    expect(res.status).toBe(401);
  });

  test('creates a post when authenticated', async () => {
    const res = await request(app)
      .post('/posts')
      .set('Authorization', `Bearer ${janeToken}`)
      .send({ title: 'My First Post', content: 'Hello world.' });

    expect(res.status).toBe(201);
    expect(res.body.data.post.title).toBe('My First Post');
    postId = res.body.data.post.id;
  });

  test('rejects empty title', async () => {
    const res = await request(app)
      .post('/posts')
      .set('Authorization', `Bearer ${janeToken}`)
      .send({ title: '', content: 'Has content but no title' });

    expect(res.status).toBe(400);
  });

  test('lists posts publicly without auth', async () => {
    const res = await request(app).get('/posts');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.posts)).toBe(true);
  });

  test('prevents a non-owner from updating the post', async () => {
    const res = await request(app)
      .put(`/posts/${postId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Hijacked', content: 'Should not work' });

    expect(res.status).toBe(403);
  });

  test('prevents a non-owner from deleting the post', async () => {
    const res = await request(app)
      .delete(`/posts/${postId}`)
      .set('Authorization', `Bearer ${bobToken}`);

    expect(res.status).toBe(403);
  });

  test('allows the owner to update their own post', async () => {
    const res = await request(app)
      .put(`/posts/${postId}`)
      .set('Authorization', `Bearer ${janeToken}`)
      .send({ title: 'Updated Title', content: 'Updated content.' });

    expect(res.status).toBe(200);
    expect(res.body.data.post.title).toBe('Updated Title');
  });

  test('returns 404 for a nonexistent post', async () => {
    const res = await request(app)
      .put('/posts/999999')
      .set('Authorization', `Bearer ${janeToken}`)
      .send({ title: 'Ghost', content: 'Does not exist' });

    expect(res.status).toBe(404);
  });

  test('allows the owner to delete their own post', async () => {
    const res = await request(app)
      .delete(`/posts/${postId}`)
      .set('Authorization', `Bearer ${janeToken}`);

    expect(res.status).toBe(200);
  });
});
