# Product Requirements Document (PRD): SuDu AI Production Order Dashboard

| Document Metadata | Details |
| :--- | :--- |
| **Product Name** | SuDu AI ERP — Production Order Management Module |
| **Document Version** | 1.2 (MVP / Technical Prototype — Render hosting, Prisma, as-built) |
| **Hosting Target** | Render Free Tier (Static Site + Web Service + Render Postgres) |
| **Target Audience** | Engineering Stakeholders, Product Management, Executive Leadership |

---

## 1. Executive Summary & Strategic Alignment

### 1.1 Problem Statement
Manufacturing floor managers often rely on fragmented spreadsheets, manual tracking boards, or disconnected legacy tools to track production runs. This creates visibility gaps, delays in updating order progress, and bottlenecks in prioritizing high-urgency jobs.

### 1.2 Product Vision & Business Value
The **Production Order Dashboard** is a foundational module within SuDu AI’s AI-driven ERP and MES platform. By centralizing production order creation, real-time status tracking, and automated priority scoring into a single responsive interface, this module eliminates manual status chasing and lays the data foundation required to achieve SuDu AI’s core mission: **automating 80% of routine manufacturing operations**.

---

## 2. User Personas & User Stories

### 2.1 Primary Persona: Manufacturing Floor Manager
* **Role:** Oversees daily production schedules, resource allocation, and order fulfillment timelines.
* **Pain Points:** Lacks real-time visibility into pending vs. active orders; manually calculates which orders need immediate attention based on deadlines and batch sizes.

### 2.2 Core User Stories
* **US-1 (View Orders):** As a manufacturing manager, I want to view a structured list of all production orders with their ID, product name, quantity, current status, and due date so I can monitor floor workload at a glance.
* **US-2 (Create Order):** As a manufacturing manager, I want to submit a new production order with a product name, target quantity, and due date so new customer demand enters the production queue immediately.
* **US-3 (Update Status):** As a manufacturing manager, I want to advance or toggle an order's status (e.g., *Pending* → *In Progress* → *Completed*) with a single click so shop-floor progress is reflected in real time.
* **US-4 (AI Prioritization - Stretch):** As a manufacturing manager, I want orders to display an automated priority score derived from batch size and deadline urgency so I can sequence critical runs first without manual triage.

---

## 3. Functional Requirements

### 3.1 Frontend Application (Vue.js)
* **FR-FE-01 (Framework & Architecture):** Built as a Single-Page Application (SPA) using **Vue 3** (Composition API preferred) with modular, reusable components.
* **FR-FE-02 (State Management):** Centralized store using **Pinia** (or Vuex) to manage order state, loading states, and asynchronous API mutations.
* **FR-FE-03 (Order List View):** Render a tabular or card-grid view displaying:
  * `Order ID` (Unique identifier)
  * `Product Name` (String)
  * `Quantity` (Formatted integer)
  * `Status` (Visual badge: *Pending*, *In Progress*, *Completed*)
  * `Due Date` (Human-readable date format)
  * *(Optional)* `Priority Score` (Calculated indicator)
* **FR-FE-04 (Order Creation Form):** Interactive form with client-side validation containing:
  * **Product Name:** Required text input.
  * **Quantity:** Required numeric input (`> 0`).
  * **Due Date:** Required native or accessible date picker.
* **FR-FE-05 (Status Mutation Action):** Action button/control per order row allowing immediate status updates (e.g., toggling between *Pending* and *In Progress*, or progressing to *Completed*) with optimistic or confirmed UI feedback.
* **FR-FE-06 (Responsiveness & Accessibility):**
  * Responsive layout supporting desktop monitors and shop-floor tablets.
  * WCAG-aligned basics: semantic HTML (`<table>`, `<form>`, `<label>`), keyboard tab-order navigability, focus indicators, and descriptive `aria-label` attributes on interactive controls.

### 3.2 Backend REST API (Node.js)
* **FR-BE-01 (Runtime & Framework):** Built on **Node.js** using **Express.js** with clean separation of concerns (Routes → Controllers → Services → Data Access Layer). The Data Access Layer is implemented with **Prisma ORM** (see FR-BE-06); services never issue raw SQL directly.
* **FR-BE-02 (API Endpoints):**

| Method | Endpoint | Description | Request Body / Params | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/orders` | Retrieve all production orders | Optional query params (e.g., status filter) | `200 OK` (JSON Array of orders) |
| `POST` | `/api/orders` | Create a new production order | `{ productName, quantity, dueDate }` | `201 Created` (Created order object) |
| `PATCH` | `/api/orders/:id` | Update status of an existing order | Param: `id`; Body: `{ status }` | `200 OK` (Updated order object) |

* **FR-BE-03 (Input Validation):** Server-side validation middleware/logic enforcing:
  * `productName`: Non-empty sanitized string.
  * `quantity`: Positive integer (`> 0`).
  * `dueDate`: Valid ISO-8601 date string.
  * `status`: Allowed enum value (`Pending`, `In Progress`, `Completed`).
* **FR-BE-04 (Data Persistence):** **PostgreSQL** is the single supported database, in every environment:
  * **Local:** A native Postgres server (e.g., DBngin, Homebrew, or Postgres.app; Docker via `server/docker-compose.yml` optional). Schema is created by Prisma Migrate, not by `init.sql`.
  * **Production:** **Render Postgres** (free instance), provisioned in the same region as the API service.
  * **Connection config:** A single `DATABASE_URL` connection string in every environment (e.g., `postgresql://app:<password>@localhost:5433/sudu` locally; Render-injected in production). Prisma reads this one variable, so the discrete `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` variables are retired. SSL is enabled when connecting via an external URL.
  * **Schema & seed:** Managed by Prisma Migrate and a Prisma seed script (see FR-BE-06). `prisma migrate deploy` only applies migrations not yet recorded in the `_prisma_migrations` table, so it is safe to run on every deploy. The seed script upserts the demo user and inserts sample orders only when the orders table is empty, so re-running it doesn't create duplicates.
  * SQLite is **not** used: Render free web services have an ephemeral filesystem, so any file-based database would be wiped on every restart, redeploy, or spin-down.
* **FR-BE-05 (Standardized Error Handling):** Centralized error-handling middleware returning structured JSON error payloads (`{ error: { code, message, details } }`) with appropriate HTTP status codes (`400 Bad Request`, `404 Not Found`, `422 Unprocessable Entity`, `500 Internal Server Error`).
* **FR-BE-06 (ORM — Prisma):** The backend uses **Prisma ORM** (`prisma` CLI as a dev dependency, `@prisma/client` at runtime) as its single data-access tool.
  * **Schema as source of truth:** All models live in `server/prisma/schema.prisma`. This includes the existing `User` model (migrated from `db/init.sql`) and the new `ProductionOrder` model. `db/init.sql` is retired once the baseline migration exists.
  * **Indicative `ProductionOrder` model:**
    ```prisma
    enum OrderStatus {
      PENDING     @map("Pending")
      IN_PROGRESS @map("In Progress")
      COMPLETED   @map("Completed")
    }

    model ProductionOrder {
      id            Int         @id @default(autoincrement())
      productName   String      @map("product_name")
      quantity      Int
      status        OrderStatus @default(PENDING)
      dueDate       DateTime    @map("due_date") @db.Date
      createdAt     DateTime    @default(now()) @map("created_at")
      updatedAt     DateTime    @updatedAt @map("updated_at")

      @@index([status])
      @@index([dueDate])
      @@map("production_orders")
    }
    ```
    `priorityScore` is **not stored**: it is computed at read time (see FR-OPT-02) because deadline urgency changes every day, so a stored value would go stale. A database `CHECK (quantity > 0)` constraint backs up the API validation.
    The API exposes the status values exactly as FR-BE-03 defines them (`Pending`, `In Progress`, `Completed`), and the database stores those same strings via `@map`. The camelCase field names Prisma returns line up with the API's request and response bodies, with no hand-written mapping.
  * **Migrations:** `prisma migrate dev` creates versioned SQL migrations in `server/prisma/migrations/`, which are committed to Git. Production runs only `prisma migrate deploy`, never `migrate dev` or `db push`.
  * **Seed:** `server/prisma/seed.js` upserts a demo login (`demo@sudu.ai`) and inserts 12 realistic sample orders (due dates relative to today) only when the table is empty. It is run with `npm run db:seed`.
  * **Client lifecycle:** One shared `PrismaClient` instance per process (`server/src/lib/prisma.js`), disconnected on `SIGTERM` so Render can shut the service down cleanly.
  * **Error mapping:** The central error handler (FR-BE-05) translates Prisma errors into the standard error payload: `P2025` (record not found) → `404`, `P2002` (unique constraint) → `409`, and validation errors → `400`.
  * **Version (as built):** Prisma **7.10.1**. Prisma 7 requires the `@prisma/adapter-pg` driver adapter and a `prisma.config.ts` file (datasource URL, migrations path, seed command). The new `prisma-client` generator emits TypeScript into `server/src/generated/prisma/`, which Node ≥ 22.18 loads natively via type stripping, so the project needs no build step. Prisma 8 was only a release candidate at build time and is intentionally not used.
  * **Local migration permissions:** `prisma migrate dev` creates a temporary "shadow" database, so the local DB user needs the `CREATEDB` privilege (`ALTER ROLE app CREATEDB;`). Production only uses `migrate deploy`, which needs no shadow database.
  * **Render build:** Because `NODE_ENV=production` makes `npm ci` skip devDependencies, the build command uses `npm ci --include=dev` so the `prisma` CLI is available (alternatively, list `prisma` under `dependencies`).
  * **npm scripts:** `db:migrate` = `prisma migrate deploy`, `db:migrate:dev` = `prisma migrate dev`, `db:seed` = `prisma db seed`, `db:reset` = `prisma migrate reset`, `db:studio` = `prisma studio`, and `postinstall` = `prisma generate`.

### 3.3 Optional / Stretch Features (P1 / P2)
* **FR-OPT-01 (Authentication) — implemented:** JWT-based middleware protecting all `/api/orders` routes. Short-lived access token (15 min) sent as `Authorization: Bearer`; long-lived refresh token (7 days) in an `HttpOnly` cookie scoped to `/api/auth`, rotated on refresh and revocable via `token_version` (`POST /api/auth/logout-all`). Endpoints: `register`, `login`, `refresh`, `logout`, `logout-all`, `me`.
* **FR-OPT-02 (AI-Driven Priority Scoring) — implemented:** Rule-based scoring service computing `priorityScore` (1–100) at read time: `1 + 99 × (0.7 × urgency + 0.3 × size)`, where urgency is 1 when due today or overdue and falls linearly to 0 at 30+ days out, and size = `log10(quantity) / 4` capped at 1. Completed orders return `null`.
* **FR-OPT-03 (Cloud Deployment):** Promoted to a core requirement — see **§4.3 Hosting & Deployment (Render Free Tier)**.

---

## 4. Non-Functional Requirements & Architecture

### 4.1 Scalability & Distributed Systems Readiness
* **Database Indexing & Pagination:** Schema designed with indexes on `status` and `due_date` (declared as `@@index` in the Prisma schema); API structured to seamlessly support cursor- or offset-based pagination (`?page=1&limit=50`, mapped to Prisma `skip`/`take` or `cursor`) when order volume scales into tens of thousands.
* **Stateless API Tier:** Backend maintains zero in-memory session state, enabling horizontal scaling behind a load balancer. (The Render free tier runs a single instance; statelessness keeps the move to a paid, multi-instance plan a configuration change rather than a code change.)
* **Microservice Extraction Path:**
  * Isolate Order Management into an independent **Order Service** owning its dedicated database.
  * Introduce an asynchronous message broker (e.g., RabbitMQ or Kafka) to publish domain events (`OrderCreated`, `OrderStatusUpdated`) consumed by downstream Inventory, Procurement, and Scheduling microservices.
  * Add a **Redis** caching layer for frequently queried active order dashboards.

### 4.2 Quality Assurance & Testing Strategy
* **Backend Unit & Integration Tests (Mandatory):** Minimum of 2 automated tests (built with **Mocha + Chai + Supertest**; Jest was not used because its module loader cannot import Prisma 7's generated TypeScript client without an extra transform) covering:
  1. Valid order creation (`POST /api/orders` returning `201` and persisting data).
  2. Validation failure handling (`POST /api/orders` with negative quantity or invalid date returning `400`).
* **Frontend Component Tests (Optional):** At least 1 test using **Vue Test Utils** + **Vitest/Jest** verifying order list rendering from store state.
* **Test Database:** Backend integration tests run against a separate local/CI Postgres database (`sudu_test`, configured in `server/.env.test`; the suite refuses to run unless the database name ends in `_test`), never against the Render production database. The test setup runs `prisma migrate deploy` once, then truncates all tables before each test, so every test starts from the same data.

### 4.3 Hosting & Deployment (Render Free Tier)

#### 4.3.1 Topology
All three resources are created in the **same Render region** so the API reaches the database over Render's private network.

| Component | Render Resource | Plan | Build Command | Start / Publish |
| :--- | :--- | :--- | :--- | :--- |
| Frontend (`/client`) | **Static Site** | Free | `npm ci && npm run build` | Publish directory: `dist` |
| Backend (`/server`) | **Web Service** (Node) | Free | `npm ci --include=dev && npm run db:migrate && npm run db:seed` (`prisma generate` runs via `postinstall`) | `npm start` (`node src/server.js`) |
| Database | **Render Postgres** | Free | — | — |

* **Infrastructure as code:** A `render.yaml` Blueprint at the repository root defines all three resources, so the whole stack can be recreated from Git in one step.
* **SPA routing:** The static site has a rewrite rule `/* → /index.html` so Vue Router deep links don't return 404.
* **Health check:** The API exposes `GET /healthz` (returns `200` and runs a lightweight `SELECT 1`), configured as the Render health check path.
* **Auto-deploy:** Both services auto-deploy on push to `main`.

#### 4.3.2 Environment Variables

| Service | Variable | Source / Value |
| :--- | :--- | :--- |
| Backend | `DATABASE_URL` | Render Postgres **Internal** Database URL (linked via Blueprint `fromDatabase`) |
| Backend | `NODE_ENV` | `production` |
| Backend | `CLIENT_ORIGIN` | The static site's URL (e.g., `https://sudu-client.onrender.com`), used for CORS |
| Backend | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Generated by Render (`generateValue: true`); never committed |
| Backend | `PORT` | Injected by Render; the server must listen on `process.env.PORT` |
| Frontend | `VITE_API_BASE_URL` | The API's URL (e.g., `https://sudu-api.onrender.com/api`); baked in **at build time** |

* `.env` files are for local development only. The production start command must not depend on `--env-file=.env`, since no `.env` file exists on Render.

#### 4.3.3 Free-Tier Constraints & Mitigations
*Limits as understood at time of writing — re-check against Render's current free-tier documentation before launch.*

| Constraint | Impact | Mitigation |
| :--- | :--- | :--- |
| Web service **spins down after ~15 min idle**; cold start can take up to ~1 minute | First request after idle is slow; frontend calls may appear to hang | Frontend shows a "Waking up server…" loading state and uses a generous request timeout (≥ 60s) with one retry. Optionally ping `/healthz` before a demo. |
| Free Postgres **expires ~30 days after creation** (short grace period before deletion) | Demo data and the database itself are lost | Treat production data as disposable; migration + seed scripts recreate the DB in minutes. Record the expiry date in the README; upgrade to a paid instance if the demo must outlive it. |
| Free Postgres: ~1 GB storage, **no backups**, one free DB per workspace | No point-in-time recovery | Acceptable for prototype scope; no real customer data stored. |
| Monthly free instance-hour cap shared across the workspace | Service suspends if exceeded | Single web service stays within the cap; avoid running multiple free services in the same workspace. |
| Ephemeral filesystem, no persistent disk, no pre-deploy command | Local files lost on restart; migrations can't use a pre-deploy hook | All state lives in Postgres; `prisma migrate deploy` runs in the build command and only applies migrations that haven't run yet. A failed migration fails the build, so the previous version stays live. |
| Single instance, no horizontal scaling | Load-balancing claims in §4.1 can't be shown live | Documented as a paid-plan upgrade path. |

#### 4.3.4 Cross-Origin & Auth Considerations
* Frontend and API live on different `*.onrender.com` subdomains. Because `onrender.com` is on the Public Suffix List, browsers treat them as **cross-site**, not just cross-origin.
* CORS: the API allows only `CLIENT_ORIGIN`, with `credentials: true` if cookies are used.
* **As built:** the access token travels in the `Authorization` header (unaffected by cookie policies); only the refresh token is a cookie. A blocked refresh cookie therefore means "sign in again after 15 minutes", not a broken app.
* If JWT auth (FR-OPT-01) uses a refresh-token cookie, it must be `HttpOnly; Secure; SameSite=None`. Browsers that block third-party cookies (e.g., Safari) may still reject it. Preferred mitigations, in order: (1) a custom domain with the frontend and API on subdomains of the same registrable domain (e.g., `app.example.com` / `api.example.com`); or (2) for the prototype, send the access token in the `Authorization` header and keep the refresh token out of cross-site cookies.

---

## 5. Deliverables & Acceptance Criteria

| Deliverable | Acceptance Criteria |
| :--- | :--- |
| **Source Code Repository** | Clean, modular GitHub repository separated into `/client` (frontend) and `/server` (backend) directories with consistent linting/formatting. |
| **Database Setup** | Prisma schema (`server/prisma/schema.prisma`), committed migrations (`server/prisma/migrations/`), and a seed script (`server/prisma/seed.js`) that populates realistic sample manufacturing orders. All of these run unchanged against local Postgres and Render Postgres. |
| **Render Blueprint** | `render.yaml` at the repo root defining the Static Site, Web Service, and Postgres database (all `plan: free`, same region), with env vars wired as in §4.3.2. |
| **Automated Test Suite** | Runnable via `npm test` with all backend (and optional frontend) tests passing. |
| **README Documentation** | Includes local setup guide, **Render deployment guide**, architectural overview, tech stack rationale, scalability roadmap, assumptions (including free-tier limits such as cold starts and the database expiry date), and a **1-paragraph non-technical stakeholder summary**. |
| **AI Usage Log** | Dedicated README section documenting exact prompts, relevant AI outputs, and human engineering modifications/validations applied. |
| **Live Demo** | Public Render URLs for the frontend (Static Site) and API (Web Service) linked in the README; a fresh deploy from `render.yaml` reaches a working, seeded dashboard. |

---

## 6. Assumptions & Scope Guardrails
* **User Roles:** Single-role access (Manufacturing Manager) is assumed for the prototype; granular RBAC (e.g., Operator vs. Admin) is deferred to post-MVP.
* **Inventory Validation:** Creating a production order assumes raw materials are available; cross-module inventory reservation is out of scope for this prototype.
* **Hosting Budget:** The prototype runs entirely on Render's free tier at zero cost. Cold starts, the free database's expiry window, and the lack of backups are accepted trade-offs; production data is treated as disposable demo data.
* **Time-Box Priority:** Within the 4–6 hour target window, code cleanliness, test reliability, architectural clarity, and thorough documentation take strict precedence over UI styling complexity.