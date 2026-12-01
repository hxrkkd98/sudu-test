# SuDu AI — Production Order Dashboard

A prototype module of SuDu AI's ERP/MES platform: floor managers create production orders, move them through **Pending → In Progress → Completed** with one click, and see an automatic **priority score** that tells them what to run first.

| | |
| :--- | :--- |
| **Live demo** | **https://sudu-client.onrender.com/login** (API health: https://sudu-api.onrender.com/healthz). Hosted on Render's free tier, so the first request after ~15 min idle can take up to a minute while the server wakes up. |
| **Demo login** | `demo@sudu.ai` / `demo12345` (created by the seed script) |
| **Spec** | [prd.md](prd.md) |

## Summary for non-technical stakeholders

Today, production orders on the shop floor are tracked in spreadsheets and on whiteboards, so nobody has one up-to-date view of what is waiting, what is running, and what is late. This dashboard replaces that with a single web page, usable on desktop and on a shop-floor tablet, where a manager adds a new order in seconds, updates its progress with one tap, and sees every order ranked by an automatic priority score that combines how soon it is due and how big the batch is. The result is less time chasing status, fewer missed deadlines, and a clean digital record of every order, which is the data foundation SuDu AI needs to automate routine manufacturing decisions later.

---

## Contents
1. [Tech stack](#tech-stack)
2. [Architecture](#architecture)
3. [Local setup](#local-setup)
4. [Running tests](#running-tests)
5. [API reference](#api-reference)
6. [Deploying to Render (free tier)](#deploying-to-render-free-tier)
7. [Scalability roadmap](#scalability-roadmap)
8. [Assumptions & known limitations](#assumptions--known-limitations)
9. [AI usage log](#ai-usage-log)

---

## Tech stack

| Layer | Choice | Why |
| :--- | :--- | :--- |
| Frontend | **Vue 3** (Composition API, `<script setup>`), **Pinia**, **Vue Router**, **Vite** | Required by the PRD. Pinia gives one place for orders, auth and loading state; Vite builds a static bundle Render can host for free. |
| Backend | **Node.js 24**, **Express 5** | Express 5 forwards async errors to the error handler natively, so controllers have no try/catch boilerplate. |
| ORM | **Prisma 7** + `@prisma/adapter-pg` | Schema-as-code, versioned SQL migrations, typed queries. Prisma 7 emits a TypeScript client that Node ≥ 22.18 runs directly, with no build step. |
| Database | **PostgreSQL** (DBngin locally, Render Postgres in production) | Same engine everywhere. SQLite is ruled out because Render's free filesystem is wiped on every restart. |
| Validation | **zod** | Declarative request schemas, with field-level error details. |
| Auth | **JWT**: access token (Bearer header) + refresh token (HttpOnly cookie) | Works when the SPA and API are on different `*.onrender.com` sites. |
| Tests / lint | **Mocha + Chai + Supertest** (API), **Vitest + Vue Test Utils** (UI), **ESLint** (+ `eslint-plugin-vue`) | Mocha uses Node's own loader, so it can import Prisma's generated TypeScript client; Jest cannot without a transform. |
| Hosting | **Render** free tier: Static Site + Web Service + Postgres, defined in [`render.yaml`](render.yaml) | Zero cost, and the whole stack is reproducible from Git. |

## Architecture

```
┌────────────────────────┐   HTTPS (JSON)    ┌──────────────────────────────────────────┐   SQL   ┌──────────────┐
│  client/  (Vue SPA)    │ ───────────────▶ │  server/  (Express API)                   │ ──────▶ │  PostgreSQL   │
│  views → components    │  Bearer token +   │  routes → controllers → services → Prisma │ Prisma  │  users        │
│  Pinia stores → api/   │  refresh cookie   │  middleware: auth · validate · errors     │         │  production_  │
└────────────────────────┘                   └──────────────────────────────────────────┘         │  orders       │
   Render Static Site                           Render Web Service (free)                         └──────────────┘
                                                                                                    Render Postgres
```

**Backend request flow:** `routes/*.routes.js` (URL + middleware chain) → `middleware/validate.js` (zod: parse and sanitize, else 400) → `controllers/*.controller.js` (HTTP in/out only) → `services/*.service.js` (business rules, Prisma calls) → `lib/prisma.js` (one shared client). Every error ends in `middleware/errorHandler.js`, which always responds with:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed",
             "details": [{ "field": "quantity", "message": "quantity must be greater than 0" }] } }
```

**Priority score** (`server/src/services/priority.service.js`), computed at read time because urgency changes daily:

```
score   = 1 + 99 × (0.7 × urgency + 0.3 × size)          → 1..100, null when Completed
urgency = 1 if due today/overdue, else max(0, 1 − daysLeft/30)
size    = min(1, log10(quantity) / 4)                     → 10,000 units = full weight
```
In the UI, 70 and above is shown as **High**, 40–69 as **Medium**, and below 40 as **Low**.

**Auth flow:** `login`/`register` return `{ user, accessToken }` and set the `refresh_token` cookie (HttpOnly, `Path=/api/auth`, `SameSite=None; Secure` in production). The SPA sends `Authorization: Bearer <accessToken>`. On a 401 it calls `POST /api/auth/refresh` once and replays the request. `POST /api/auth/logout-all` bumps `users.token_version`, which invalidates every refresh token.

**Cold starts:** the API client (`client/src/api/http.js`) uses a 60 s timeout, retries GETs once (never POSTs, so no duplicate orders), and shows a "Waking up the server…" banner after 2.5 s.

Folder-level detail lives in [CLAUDE.md](CLAUDE.md).

## Local setup

**Prerequisites:** Node.js **≥ 22.18** (24 recommended) and a local PostgreSQL server. This project was developed with **DBngin** (Postgres 18 on port **5433**). Homebrew `postgresql@17`, Postgres.app, or the optional `server/docker-compose.yml` work too; just match the port in `DATABASE_URL`.

### 1. Create the database user and databases (once)
Run this as the `postgres` superuser, for example from pgAdmin's Query Tool on the `postgres` database, or with `psql -h localhost -p 5433 -U postgres`:
```sql
CREATE ROLE app LOGIN PASSWORD 'app_password' CREATEDB;  -- CREATEDB: Prisma needs it for its shadow database
CREATE DATABASE sudu      OWNER app;                     -- development
CREATE DATABASE sudu_test OWNER app;                     -- automated tests (wiped on every run)
```

### 2. Backend
```bash
cd server
cp .env.example .env            # set DATABASE_URL (port 5433 for DBngin) and JWT secrets
cp .env.test.example .env.test  # points at sudu_test
npm install                     # also runs `prisma generate`
npm run db:migrate              # apply migrations to sudu
npm run db:seed                 # demo user + 12 sample orders
npm run dev                     # http://localhost:3000  (health: /healthz)
```

### 3. Frontend (second terminal)
```bash
cd client
npm install
npm run dev                     # http://localhost:5173
```
Open http://localhost:5173 and sign in with `demo@sudu.ai` / `demo12345`. In development, Vite proxies `/api` to `localhost:3000`, so no CORS or cookie setup is needed.

### Useful database commands (run in `server/`)
| Command | What it does |
| :--- | :--- |
| `npm run db:migrate:dev -- --name <change>` | After editing `prisma/schema.prisma`: creates and applies a new migration |
| `npm run db:migrate` | Applies pending migrations (what production runs) |
| `npm run db:seed` | Seeds the demo user and orders (orders only if the table is empty) |
| `npm run db:reset` | Drops all data, re-applies migrations, and re-seeds |
| `npm run db:studio` | Prisma Studio: a browser GUI for the data (pgAdmin works too) |

## Running tests
```bash
cd server && npm test    # 26 API + unit tests against sudu_test (Mocha + Chai + Supertest)
cd client && npm test    # component tests (Vitest + Vue Test Utils)
npm run lint             # ESLint (flat config) in server/ and client/
```
The API suite applies migrations to `sudu_test` before running and truncates tables before each test. As a safeguard it refuses to run unless the database name ends in `_test`.

## API reference
All `/api/orders` routes require `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Body / query | Success |
| :--- | :--- | :--- | :--- |
| `GET` | `/healthz` | — | `200 {status, db}` (`503` if the DB is unreachable) |
| `POST` | `/api/auth/register` | `{ email, password (≥8), name? }` | `201 { user, accessToken }` + refresh cookie |
| `POST` | `/api/auth/login` | `{ email, password }` | `200 { user, accessToken }` + refresh cookie |
| `POST` | `/api/auth/refresh` | refresh cookie | `200 { user, accessToken }` (rotates cookie) |
| `POST` | `/api/auth/logout` · `/logout-all` | — | `200 { ok: true }` |
| `GET` | `/api/auth/me` | — | `200 { user }` |
| `GET` | `/api/orders` | `?status=Pending\|In Progress\|Completed&page=1&limit=50&sort=dueDate\|createdAt\|id&order=asc\|desc` | `200 [order]` + `X-Total-Count` header |
| `GET` | `/api/orders/summary` | — | `200 { total, byStatus: { Pending, "In Progress", Completed } }` |
| `POST` | `/api/orders` | `{ productName, quantity, dueDate: "YYYY-MM-DD" }` | `201 order` + `Location` header |
| `PATCH` | `/api/orders/:id` | `{ status }` | `200 order` |

Order shape: `{ id, productName, quantity, status, dueDate, priorityScore, createdAt, updatedAt }`.
Error codes: `400 VALIDATION_ERROR / INVALID_JSON`, `401 UNAUTHORIZED`, `404 NOT_FOUND`, `409 CONFLICT`, `500 INTERNAL_ERROR`.

## Deploying to Render (free tier)

Everything is defined in [`render.yaml`](render.yaml): a Postgres database `sudu-db`, the API web service `sudu-api` (`rootDir: server`), and the static site `sudu-client` (`rootDir: client`), all on `plan: free` in one region.

1. Push the repo to GitHub.
2. In Render, choose **New → Blueprint**, select the repo, and review the plan. When prompted, set `SEED_DEMO_PASSWORD` (leave it empty to keep `demo12345`).
3. Render then provisions everything automatically:
   - **API build:** `npm ci --include=dev && npm run db:migrate && npm run db:seed`
   - **API start:** `npm start`
   - **API health check:** `/healthz`
   - **Client build:** `npm ci && npm run build`, published from `dist/`, with an SPA rewrite `/* → /index.html`
   - **Wiring:** `DATABASE_URL` (internal URL), the JWT secrets (generated), `CLIENT_ORIGIN` and `VITE_API_BASE_URL` (each service's host) are all set by the Blueprint.
4. Put the two URLs in the **Live demo** row at the top of this README.

**Before applying, check these:**
- **Region:** the Blueprint uses `oregon`. Change all three entries together if you want a region closer to your users.
- **Names:** service names become URLs. If a name is taken, Render adds a suffix, and the `fromService` references follow it automatically.
- **Static-site env:** if `VITE_API_BASE_URL` comes out empty, set it by hand on the static site (e.g. `https://sudu-api.onrender.com/api`) and redeploy. It is read at build time. Do the same for `CLIENT_ORIGIN` on the API if CORS fails.
- **Postgres version:** the Blueprint asks for Postgres 17, while local development uses 18. The migrations use only standard SQL, so both work.

**Free-tier behavior to expect** (re-check Render's current limits before relying on them):

| Limit | Effect | How the app copes |
| :--- | :--- | :--- |
| API sleeps after ~15 min idle; waking takes up to ~1 min | First request is slow | "Waking up the server…" banner, 60 s timeout, GET retry. Open `/healthz` a minute before a demo. |
| Free Postgres expires ~30 days after creation | Data and database are deleted | Data is demo-only; create a new DB and redeploy, and migrations + seed rebuild it. **Record the expiry date here: _____** |
| ~1 GB storage, no backups | No recovery | Acceptable for a prototype |
| No pre-deploy command | — | Migrations run in the build command and are idempotent; a failed migration fails the build and the old version stays live |
| Single instance | No horizontal scaling | The API is stateless, so scaling is a plan change, not a code change |

**Cross-site cookies:** `*.onrender.com` subdomains are treated as different sites. The access token uses a header, so it is unaffected. The refresh cookie (`SameSite=None; Secure`) may be blocked by Safari, in which case users simply sign in again after the 15-minute access token expires. Using a custom domain for both apps (`app.example.com` + `api.example.com`) removes this issue.

## Scalability roadmap
- **Pagination:** already server-side (`page`/`limit` with `X-Total-Count`); switch to cursor pagination (`WHERE id > cursor`) once order volume reaches tens of thousands.
- **Indexes:** on `status` and `due_date` today; add a composite `(status, due_date)` when filtered + sorted queries dominate.
- **Priority at scale:** the score is currently computed per page in Node. To sort the full table by priority, persist it in a nightly job, or compute it in SQL as an expression column.
- **Stateless API:** there is no server-side session, so horizontal scaling behind a load balancer requires no code changes.
- **Service extraction:** split Order Management into its own service owning its database, and publish `OrderCreated` / `OrderStatusUpdated` events (RabbitMQ or Kafka) for Inventory, Procurement and Scheduling to consume.
- **Caching:** Redis for the summary counts and hot dashboard queries, invalidated on order events.
- **Hardening:** rate-limit `/api/auth/*`, add structured logging and request IDs, run CI on every PR with a Postgres service container, and use paid Render plans for backups.

## Assumptions & known limitations
- **Users and roles:** single role (floor manager). Anyone can register; restrict registration or add RBAC before any real use.
- **Status changes:** any valid status can be set via the API. The UI offers Start → Complete → Reopen, plus Pause (In Progress → Pending).
- **Due dates:** calendar dates (no time). Past due dates are accepted by the API (back-entry of late orders) but blocked by the form's date picker. Priority "days left" is calculated in UTC.
- **Materials:** raw-material availability is assumed; there is no inventory reservation.
- **Access token storage:** the access token is kept in `sessionStorage` so a page reload in the same tab keeps you signed in. That's a prototype trade-off: a production build should keep it in memory only and rely on the refresh cookie on a same-site custom domain.
- **Security audit:** `npm audit` flags `effect`, used inside the Prisma CLI's config loader. It runs only during CLI commands such as migrate and generate, never in the running API. The suggested "fix" downgrades Prisma by two major versions, so it was not applied.

## AI usage log

This project was built with **Claude Code** (Anthropic) as a pair programmer, in one working session. The human developer set direction, made the product and infrastructure decisions, and reviewed the results. Claude drafted the specs, code, tests and docs, and checked them by running them.

| # | Prompt (developer, verbatim) | What the AI produced | Human decisions and changes / validation |
| :- | :--- | :--- | :--- |
| 1 | "read through the prd.md, i need make some modification, i will use Render free tier as the server hosting for frontend and backend and using also the Render Postgres database" | Rewrote the PRD for Render: Postgres everywhere (SQLite dropped because the free filesystem is ephemeral), a new §4.3 on topology, env vars, free-tier limits and cross-site cookie risk; flagged existing code issues (`--env-file` start script, no `DATABASE_URL` support) | Developer chose Render, then trimmed the PRD metadata by hand |
| 2 | "do really need docker for the backend?" | Explained that Docker was only used for local Postgres; compared Homebrew, Postgres.app and Docker | Developer chose a native Postgres (DBngin) |
| 3 | "how i can connect local postgresql i have install pg4" / "me is using dbgin app, the port for my local is 5433" | Found that pgAdmin is only a client; detected DBngin Postgres 18 on port 5433; created the `app` role and database; updated `.env`; verified with a live query | Developer provided the DBngin port |
| 4 | "can include prism orm for the server side in the document" | Added PRD FR-BE-06 (Prisma): schema, migrations, seed, error mapping, Render build flags (`--include=dev`), shadow-DB permission | Developer requested Prisma |
| 5 | "if have i want specific for this project, should create new schema or a new db" / "how to create the db?" / "unable to create" | Recommended a separate database over a schema; diagnosed pgAdmin connected as the non-superuser `app`; created `sudu` and `sudu_test` and granted `CREATEDB` | Developer chose a dedicated database |
| 6 | "now based on prd.md proceed development, make sure all the flow is correct and dependency is install also, modify the server code, because on before already have jwt authentication but not using prism. Create a read.md … and claude.md …" | Full build: Prisma 7 schema + 2 migrations, layered Express API, zod validation, error handler, priority service, Bearer + refresh-cookie auth, seed, 26 API tests; Vue 3 + Pinia SPA with optimistic updates, cold-start handling, accessibility, a component test; `render.yaml`; README; CLAUDE.md | Developer said not to contact Render ("do not connect to render but having those setting first"), so `render.yaml` was written from documented settings and not checked against Render's live docs |
| 7 | "create the template layout for after login, will have responsive sidebar (collapsible) and have topbar" | `AppLayout` with a sidebar that collapses to an icon rail on desktop (remembered) and becomes a slide-in drawer on mobile (backdrop, Esc, focus handling), a top bar with page title and account menu, nested routes, and 3 layout tests | Browser check found the order table falling back to cards at 1440px with the sidebar expanded; fixed by making the dashboard grid respond to its own width |
| 8 | "create a github respository named as sudu-test, and commit & push the code following below rules …" (atomic commits, Conventional Commits, dependency order, verify before push) | Added ESLint (none existed), fixed its 2 findings, ran lint + tests, created the repository and pushed atomic commits | Repository created as **private**, since visibility wasn't specified |

**Engineering corrections made during the build (found by running the code, not assumed):**
- **Prisma version:** `npm install prisma` resolved to `8.0.0-rc` (the `latest` tag) while `@prisma/client` was `7.10.1`. Pinned the CLI to `7.10.1`.
- **Test framework:** Prisma 7 generates a TypeScript client. Node 24 loads it natively, but Jest cannot without a transform, so the tests use Mocha (allowed by the PRD).
- **Auth bug caught by tests:** the auth service at first returned the raw user and the public user under the same `user` key. The refresh cookie was then signed without `tokenVersion`, and `/refresh` always returned 401. Two failing tests exposed it; fixed by returning the raw user and shaping the response in the controller.
- **Seeding:** upserting orders with fixed ids would leave Postgres's id sequence behind and make the next real insert fail. Orders are therefore seeded only when the table is empty.
- **Browser walkthrough** in headless Chromium (login → list → validation → create → Start → Complete → filter → reload → sign out) found two layout problems: action buttons were cut off at tablet width, and a mis-aligned card layout. Fixed with a CSS container query on the panel's width and re-checked with screenshots.
- **Production mode check:** ran `npm start` with `NODE_ENV=production` and no `.env`, confirming CORS with a bare-host origin and `SameSite=None; Secure` on the refresh cookie.
