# Personal Blogging Platform API

A secure, well-structured RESTful API for a personal blogging platform. Users can register, log in, and manage their own blog posts, with JWT-based authentication protecting all write operations and strict ownership checks so users can only edit or delete their own content.

## Tech Stack

- **Runtime:** Node.js + Express
- **Database:** PostgreSQL (see "Why PostgreSQL" below)
- **Auth:** JSON Web Tokens (`jsonwebtoken`) + password hashing with `bcryptjs`
- **Validation:** Zod
- **Docs:** Swagger UI (OpenAPI 3.0) + a Postman collection
- **Security middleware:** Helmet, CORS, rate limiting

## Why PostgreSQL?

The data here is inherently relational: one user has many posts, and every post must belong to exactly one author. PostgreSQL enforces that relationship at the database level with a foreign key (`posts.author_id -> users.id`, `ON DELETE CASCADE`), which means referential integrity is guaranteed by the database itself rather than by application logic alone. It also gives strong consistency guarantees, mature transaction support, and is trivial to host on any major cloud provider (Render, Railway, Supabase, RDS, etc.) for a project of this shape. A NoSQL store would work too, but for a clearly relational, low-document-variance domain like this, an RDBMS is the more natural and safer fit.

## Folder Structure

```
src/
  config/         DB connection pool, SQL schema, migration runner
  controllers/     Request handlers (auth, posts)
  middlewares/     JWT auth guard, validation wrapper, centralized error handler
  models/          Data-access layer (raw parameterized SQL, no ORM)
  routes/          Express routers
  utils/           ApiError class, catchAsync wrapper, JWT sign/verify helpers
  validators/      Zod schemas for request bodies/params
  app.js           Express app wiring (middleware, routes, docs)
  server.js        Entry point — connects to DB, starts the HTTP server
docs/
  swagger.yaml             OpenAPI 3.0 spec, served at /api-docs
  postman_collection.json  Importable Postman collection
```

## Setup & Run Locally

### Prerequisites
- Node.js 18+
- A running PostgreSQL instance (local or hosted)

### Steps

1. **Clone and install dependencies**
   ```bash
   git clone <your-repo-url>
   cd blog-api
   npm install
   ```

2. **Configure environment variables**

   Copy the example file and fill in your own values:
   ```bash
   cp .env.example .env
   ```
   At minimum, set `DATABASE_URL` (or the individual `DB_*` fields) and a strong, random `JWT_SECRET`.

3. **Create the database and run migrations**

   Make sure the database named in your connection string exists (e.g. `createdb blogdb` or via your provider's dashboard), then run:
   ```bash
   npm run migrate
   ```
   This creates the `users` and `posts` tables (see `src/config/schema.sql`).

4. **Start the server**
   ```bash
   npm run dev    # with auto-restart (nodemon)
   # or
   npm start      # production mode
   ```

   The API will be available at `http://localhost:5000` (or whatever `PORT` you set).

5. **Explore the API docs**

   Open `http://localhost:5000/api-docs` for an interactive Swagger UI, or import `docs/postman_collection.json` into Postman.

## Implemented Endpoints

| Method | Endpoint        | Access    | Description                                  |
|--------|-----------------|-----------|-----------------------------------------------|
| POST   | `/auth/register`| Public    | Create a new user account                     |
| POST   | `/auth/login`   | Public    | Authenticate and receive a JWT                |
| GET    | `/posts`        | Public    | List all posts (paginated via `?page=&limit=`)|
| GET    | `/posts/:id`    | Public    | Get a single post by id                        |
| POST   | `/posts`        | Protected | Create a post, linked to the logged-in user    |
| PUT    | `/posts/:id`    | Protected | Update a post — owner only                     |
| DELETE | `/posts/:id`    | Protected | Delete a post — owner only                     |
| GET    | `/health`       | Public    | Health check                                   |

Protected routes require an `Authorization: Bearer <token>` header, where `<token>` is the JWT returned from `/auth/register` or `/auth/login`.

### Example: creating a post

```bash
curl -X POST http://localhost:5000/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_jwt>" \
  -d '{"title": "My First Post", "content": "Hello, world!"}'
```

## Security & Validation Notes

- Passwords are hashed with `bcryptjs` (12 salt rounds) before storage — never stored or returned in plain text.
- JWTs are signed with `JWT_SECRET` and expire after `JWT_EXPIRES_IN` (default 1 day).
- All inputs are validated with Zod: emails must be valid format, passwords require a minimum of 8 characters, and post titles/content cannot be empty.
- Ownership is enforced server-side on `PUT`/`DELETE /posts/:id` — a user can only modify their own posts (returns `403 Forbidden` otherwise).
- Centralized error handling returns consistent JSON error shapes (`{"status": "error", "message": "..."}`) with appropriate status codes (`400`, `401`, `403`, `404`, `409`, `500`).
- Helmet sets safe HTTP headers, CORS is enabled, and a rate limiter throttles repeated requests per IP.

## Database Schema

```
users                          posts
─────                          ─────
id            SERIAL PK        id              SERIAL PK
name          VARCHAR          title           VARCHAR
email         VARCHAR UNIQUE   content         TEXT
password      VARCHAR (hash)   author_id  FK → users.id
created_at    TIMESTAMPTZ      created_at      TIMESTAMPTZ
                                updated_at      TIMESTAMPTZ
```

One user → many posts, enforced via `posts.author_id REFERENCES users.id ON DELETE CASCADE`.

## Running Tests

```bash
npm test
```

(Uses Jest + Supertest — see `__tests__/` if included in your copy, or add your own integration tests against a test database.)
