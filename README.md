# Venuro — Event Ticket Booking Platform

**Venuro** is a production-conscious Event Ticket Booking platform built with strict Test-Driven Development (TDD), PostgreSQL transactional invariants, row-level concurrency locks, database-backed idempotency, and an editorial React storefront.

---

## Functional Capabilities

- **Authentication & RBAC**: User registration (`USER` role fixed, mass-assignment protected), Argon2id password hashing, `HttpOnly` JWT cookies, double-submit CSRF protection (`X-CSRF-Token`), and an idempotent environment-configured `ADMIN` seed.
- **Event Discovery & Search**: Paginated, deterministically sorted upcoming active events (`GET /api/events`) and multi-criteria search (`GET /api/events/search`) across name/query, venue, category, date range, and price range.
- **Admin Box Office Console**: Create and update events with unique `eventCode` enforcement, atomically add capacity (`POST /api/events/:id/add-seats`), and archive events with historical bookings (`DELETE /api/events/:id`) without losing booking history.
- **Transactional Ticket Booking**: Atomic seat deduction (`SELECT ... FOR UPDATE`), exact `bigint` minor-unit money snapshots (`unitPrice`, `totalPrice`), past/sold-out/archived event guards, and `Idempotency-Key` deduplication and payload-conflict detection (`409 IDEMPOTENCY_CONFLICT`).
- **Booking History & Atomic Cancellation**: Personal booking ledger (`GET /api/bookings/me`) and owner-only cancellation (`POST /api/bookings/:id/cancel`) strictly before event start, restoring seats exactly once under concurrent requests.
- **Observability & Operations**: Structured JSON logging (Pino) with sensitive-field redaction, `X-Correlation-Id` headers, `/api/health`, `/api/ready`, OpenAPI 3.1 + Swagger UI (`/api/docs`), and graceful shutdown.

---

## Architecture & Tech Stack

Venuro uses a separated **`backend/`** + **`frontend/`** project structure (see [ADR-001](docs/adr/001-project-structure.md)):

- **Backend (`backend/`)**: Node.js, TypeScript (`strict: true`), Express.js, Prisma ORM, PostgreSQL, Zod, Argon2, JSON Web Tokens, Helmet, Pino, Swagger UI, Vitest, Supertest, `fast-check`.
- **Frontend (`frontend/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, React Hook Form + Zod, Lucide React, Vitest, React Testing Library, `axe-core`, Playwright.
- **CI/CD & Infra**: GitHub Actions (with PostgreSQL 16 service container), Docker Compose for local PostgreSQL, Neon PostgreSQL, Render/Railway (backend), Vercel (frontend).

---

## Database Model & Invariants

See [docs/database-diagram.md](docs/database-diagram.md) and [backend/prisma/schema.prisma](backend/prisma/schema.prisma).

Core invariants enforced across PostgreSQL `CHECK` constraints and transactions:
- `Total seats = Available seats + Tickets in CONFIRMED bookings`
- `available_seats >= 0`, `total_seats >= 0`, `available_seats <= total_seats`
- `ticket_price >= 0`, `ticket_count >= 1`
- Unique `users.email`, `events.event_code`, `bookings.booking_reference`, and `(idempotency_records.user_id, idempotency_key)`

---

## Folder Structure

```text
├── backend/
│   ├── prisma/              # Prisma schema, SQL migrations + CHECK constraints, admin seed
│   ├── scripts/             # k6 concurrent booking verification script
│   ├── src/
│   │   ├── config/          # Zod-validated environment configuration
│   │   ├── docs/            # OpenAPI 3.1 spec
│   │   ├── middleware/      # Auth, RBAC, CSRF, Zod validation, rate limits, error handling
│   │   ├── modules/         # auth, events, bookings, health
│   │   └── shared/          # Money (bigint), Clock, AppError, logger, prisma, http helpers
│   └── tests/               # unit/ (Vitest + fast-check) & integration/ (real PostgreSQL)
├── frontend/
│   ├── e2e/                 # Playwright end-to-end tests
│   ├── src/
│   │   ├── design-system/   # Restrained editorial UI primitives
│   │   ├── features/        # auth, events, bookings, admin
│   │   ├── lib/             # apiClient (CSRF + Idempotency-Key), formatters, types
│   │   └── pages/           # Discovery, EventDetails, Login, Register, MyBookings, Admin
│   └── tests/               # React Testing Library + axe-core tests
├── docs/                    # ADRs (001-008), traceability matrix, ERD, OpenAPI JSON, test report
├── prompts/                 # Unedited AI conversation history exports
└── .github/workflows/ci.yml # Automated CI pipeline
```

---

## Local Development Setup

### Prerequisites
- Node.js 22+
- PostgreSQL 16+ (via Docker `docker compose up -d` or local/Neon PostgreSQL)

### 1. Database & Backend Setup
```bash
cd backend
cp .env.example .env
cp .env.example .env.test
# Edit .env and .env.test with your PostgreSQL DATABASE_URL / DIRECT_URL / TEST_DATABASE_URL

npm install
npm run prisma:generate
npm run prisma:migrate:deploy
npm run db:seed
npm run dev
```
The API listens on `http://localhost:4000` (Swagger UI at `http://localhost:4000/api/docs`).

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The Vite SPA runs on `http://localhost:5173` and proxies `/api` to `http://localhost:4000`.

---

## Test Commands & Coverage

```bash
# Backend
cd backend
npm run format:check
npm run lint
npm run typecheck
npm run test:unit           # 13 files, 44 unit & property tests passing
npm run test:coverage       # 17 files, 53 unit + Neon PostgreSQL integration tests passing (84.67% stmts/lines)
npm run build

# Frontend
cd frontend
npm run format:check
npm run lint
npm run typecheck
npm run test                # 2 files, 10 RTL + axe-core tests passing
npm run test:coverage       # Coverage breakdown
npm run build
npm run test:e2e            # 4/4 Playwright E2E tests passing (desktop & mobile)
```

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for the complete observed test and coverage report.

---

## Screenshots

- [Event Discovery (Desktop)](screenshots/01-discovery-desktop.png)
- [Event Details & Booking Confirmation](screenshots/02-event-details-booking.png)
- [My Bookings & Cancellation](screenshots/03-my-bookings.png)
- [Admin Box Office Console](screenshots/04-admin-console.png)
- [Event Discovery (Mobile)](screenshots/05-discovery-mobile.png)

---

## API Documentation

- Live interactive Swagger UI: `GET /api/docs`
- Machine-readable OpenAPI 3.1 JSON: `GET /api/docs.json` and [docs/openapi.json](docs/openapi.json)
- Requirements traceability: [docs/requirements-traceability.md](docs/requirements-traceability.md)
- Architecture Decision Records: [docs/adr/](docs/adr/)

---

## Deployment Steps

1. **PostgreSQL (Neon)**: Create a Neon project and capture both the pooled `DATABASE_URL` and direct `DIRECT_URL`.
2. **Backend (Render / Railway)**:
   - Root Directory: `backend`
   - Build Command: `npm ci && npm run prisma:generate && npm run build`
   - Release / Pre-Deploy Command: `npm run prisma:migrate:deploy`
   - Start Command: `npm start`
   - Environment: `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CORS_ORIGIN=https://<your-frontend-domain>`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. **Frontend (Vercel)**:
   - Root Directory: `frontend`
   - Build Command: `npm run build`, Output Directory: `dist`
   - Environment: `VITE_API_URL=https://<your-backend-domain>/api`

---

## Known Limitations

- Cloud production hosting (Render/Railway + Vercel) has deployment configuration documented above, while local live verification was executed against Neon Cloud PostgreSQL (`ep-wispy-sound-bew9afea.c-9.us-east-2.aws.neon.tech`) and local Node/Vite servers (`localhost:4000` and `localhost:5173`).
- Complete unedited AI conversation histories should be exported and placed in `prompts/` before final archive/submission.

---

## My AI Usage

- **Tools Used**: Antigravity AI coding assistant (with Gemini model).
- **How AI Was Used**: Assisted with Phase 1 requirements/domain analysis, scaffolding the separated `backend/` and `frontend/` TypeScript projects, generating Prisma migration SQL with `CHECK` constraints, drafting unit/integration/RTL tests following Red-Green-Refactor, implementing Express modules and editorial React UI components, and authoring ADRs and OpenAPI documentation.
- **Review & Validation**: Every generated module was verified via strict TypeScript (`tsc --noEmit` / `tsc -b`), ESLint, Prettier, Vitest unit & `fast-check` property suites, and React Testing Library + `axe-core` runs. Caught and resolved Express v5 `req.params` typing, `Vite` `import.meta.env` typing, and test wording/assertion bugs directly from tool output.
- **Impact on Workflow**: Accelerated boilerplate, schema design, and test authoring while keeping human architectural direction (e.g., opting out of a monorepo in favor of separated `backend/` + `frontend/`, enforcing `Money` integer minor units, and preserving truthful AI attribution).
- **Human Engineering Judgment**: Applied directly to structure decisions, security boundaries (`HttpOnly` cookies + CSRF + strict Zod schemas), transactional concurrency locking design, and refusing to report unexecuted database/deployment checks as passing.
