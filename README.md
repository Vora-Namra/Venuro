# Venuro — Production-Grade Event Ticket Booking Platform

**Venuro** is a full-stack Event Ticket Booking platform engineered with strict **Red-Green-Refactor Test-Driven Development (TDD)**, PostgreSQL transactional invariants, pessimistic row locking (`SELECT ... FOR UPDATE`), database-backed idempotency, and an editorial React box-office storefront.

---

## Table of Contents

1. [Implemented Features & Test Case Matrix](#implemented-features--test-case-matrix)
2. [Technology Stack](#technology-stack)
3. [Backend REST API Reference](#backend-rest-api-reference)
4. [Database Architecture & Invariants](#database-architecture--invariants)
5. [Project Structure](#project-structure)
6. [Screenshots](#screenshots)
7. [Local Development Setup](#local-development-setup)
8. [Testing & Coverage](#testing--coverage)
9. [Deployment Guide](#deployment-guide)
10. [Known Limitations](#known-limitations)
11. [My AI Usage](#my-ai-usage)

---

## Implemented Features & Test Case Matrix

Every business capability is verified by automated unit, property-based (`fast-check`), real Neon PostgreSQL integration/concurrency, React Testing Library + `axe-core`, and Playwright E2E tests (**70 / 70 tests passing across 21 test files**):

| Feature Area | Implemented Capabilities | Backend Tests | Frontend & E2E Tests | Total |
| :--- | :--- | :---: | :---: | :---: |
| **Domain Core (`Money`, `Clock`, `Errors`, `Env`, `Logger`)** | `bigint` minor-unit decimal money arithmetic (`19.99 * 3 = 59.97`), injectable UTC `Clock`, typed `AppError` hierarchy, Zod env parsing, Pino sensitive-field redaction | 13 | — | **13** |
| **Authentication, RBAC & CSRF** | User registration (`USER` role fixed, mass-assignment blocked), Argon2id password hashing, HS256 JWT `HttpOnly` cookie, double-submit `X-CSRF-Token` guard, rate limiting, idempotent `ADMIN` seed | 15 | 2 (Login validation, Demo organizer quick-fill, Admin route guard) | **17** |
| **Event Management, Search & Archival** | Upcoming active listings, multi-criteria search (`q`, `name`, `venue`, `category`, date & price range), deterministic sorting & pagination, admin CRUD, unique `eventCode`, atomic `add-seats`, booking-preserving `ARCHIVED` soft-delete | 10 | 3 (Discovery + `axe-core`, Event Details, 503 preview fallback) | **13** |
| **Transactional Booking & Idempotency** | Row-locked (`SELECT ... FOR UPDATE`) seat deduction, `unitPrice`/`totalPrice` snapshots, past/sold-out/archived guards, `fast-check` seat properties, concurrent 5-seat race handling, DB-backed `Idempotency-Key` replay & `409` conflict detection | 11 | 2 (Exact checkout preview + `Idempotency-Key`, sold-out guard) | **13** |
| **Booking History & Atomic Cancellation** | User booking ledger (`GET /api/bookings/me`), owner-only cancellation before event start, single seat restoration under concurrent cancel requests | 1 | 1 (My Bookings cancel modal flow) | **2** |
| **Organizer Dashboard (Events, Attendees & Users)** | `GET /api/admin/users` (without `passwordHash`), `GET /api/events/:id/bookings` (seat totals + attendee roster), home page Organizer Workspace quick-access bar, Dashboard `Events \| Users` tabs & attendee modal | 2 | 3 (Admin seats, attendee bookings & Users tab, home quick-access bar) | **5** |
| **Observability, Health & OpenAPI** | `/api/health`, `/api/ready` (`SELECT 1` DB probe + `503` error handling), `X-Correlation-Id`, Helmet, CORS, Swagger UI `/api/docs`, OpenAPI `3.1.0` JSON | 3 | — | **3** |
| **End-to-End Browser Journeys** | Full visitor journey (Register → Discover → Book → My Bookings → Cancel) & Organizer flow (Sign in → Quick-access → Dashboard Events & Users) on Desktop Chrome & Mobile Pixel 7 | — | 4 | **4** |
| **Total Verified Automated Tests** | — | **55** | **15** | **70** |

---

## Technology Stack

### Frontend (`frontend/`)
| Technology | Purpose |
| :--- | :--- |
| **React 19 + TypeScript (Strict)** | Component UI with compile-time strictness (`strict: true`, `noUncheckedIndexedAccess: true`) |
| **Vite 6** | Fast dev server with `/api` proxy and production bundling (`AdminEventsPage` lazy chunking) |
| **Tailwind CSS v4 (`@tailwindcss/vite`)** | Editorial design tokens (`#FAF8F5` alabaster canvas, `#141413` ink, `#C84B31` accent) & responsive layouts |
| **React Router v7** | Client routing, protected routes, and URL-synced Dashboard tabs (`?tab=events\|users`) |
| **TanStack Query v5** | Server-state caching, loading/error states, and targeted cache invalidation after mutations |
| **React Hook Form + Zod** | Accessible form state and schema-driven client validation |
| **Lucide React** | Crisp stroke icons (zero emoji UI icons) |
| **Vitest + React Testing Library + `axe-core`** | Component, user-event, and WCAG accessibility verification |
| **Playwright** | Cross-viewport (Desktop Chrome & Mobile Pixel 7) end-to-end browser verification |

### Backend (`backend/`)
| Technology | Purpose |
| :--- | :--- |
| **Node.js 22+ & Express.js** | Modular monolith REST API (`routes → controllers → services → repositories`) |
| **TypeScript (Strict)** | End-to-end typed domain models, services, and error handling |
| **Prisma ORM v6** | Type-safe queries, SQL migrations, and interactive PostgreSQL transactions |
| **PostgreSQL (Neon Cloud)** | Source-of-truth relational database with `CHECK` constraints, `FOR UPDATE` row locks, and composite indexes |
| **Zod** | Strict request body/query/env validation (`.strict()` rejects mass-assignment fields like `role`) |
| **Argon2 (`argon2id`) + `jsonwebtoken`** | Memory-hard password hashing and HS256 JWT authentication in `HttpOnly` cookies |
| **Helmet, `cors`, `cookie-parser`, `express-rate-limit`** | Security headers, origin allowlist, cookie parsing, CSRF double-submit guard, and rate limiting |
| **Pino + `pino-http`** | Structured JSON logging with correlation IDs and automatic secret/token redaction |
| **Swagger UI (`swagger-ui-express`)** | Interactive API documentation at `/api/docs` + OpenAPI `3.1.0` JSON at `/api/docs.json` |
| **Vitest + Supertest + `fast-check`** | Unit, property-based, and real Neon PostgreSQL integration/concurrency test suites |

### Engineering & DevOps
- **CI/CD**: GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) running Prettier, ESLint, TypeScript, Vitest + PostgreSQL 16 service container, coverage checks, and production builds.
- **Formatting & Linting**: Prettier + ESLint v9 flat config across both `backend/` and `frontend/`.
- **Container / Local DB Option**: [docker-compose.yml](docker-compose.yml) (PostgreSQL 16 Alpine) + Neon Cloud PostgreSQL.
- **Load Verification**: [backend/scripts/k6-booking-load.js](backend/scripts/k6-booking-load.js) for concurrent booking stress tests.

---

## Backend REST API Reference

Base URL: `/api` (Envelope: `{ "success": true, "data": ..., "meta"?: ... }` or `{ "success": false, "error": { "code", "message", "details"?, "correlationId"? } }`).

### Health & Documentation
| Method | Endpoint | Auth | Description | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Liveness probe | `200` `{ status: "ok", timestamp }` |
| `GET` | `/api/ready` | Public | Readiness probe (`SELECT 1` on PostgreSQL) | `200` `{ status: "ready", db: "up" }`, `503 DB_UNAVAILABLE` |
| `GET` | `/api/docs` | Public | Interactive Swagger UI | `200` HTML |
| `GET` | `/api/docs.json` | Public | Machine-readable OpenAPI `3.1.0` contract | `200` JSON ([docs/openapi.json](docs/openapi.json)) |

### Authentication & Session
| Method | Endpoint | Auth / CSRF | Request Body | Responses & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/csrf` | Public | — | `200` `{ csrfToken }` + sets `csrf_token` cookie |
| `POST` | `/api/auth/register` | Public (Rate-limited) | `{ name, email, password }` | `201` User (`role: "USER"` fixed) + `HttpOnly` `auth_token` + `csrf_token`; `400 VALIDATION_ERROR` (rejects client `role`); `409 EMAIL_EXISTS` |
| `POST` | `/api/auth/login` | Public (Rate-limited) | `{ email, password }` | `200` User + sets session cookies; `401 INVALID_CREDENTIALS` |
| `POST` | `/api/auth/logout` | Auth + CSRF | — | `200` `{ loggedOut: true }` (clears cookies); `401`, `403 CSRF_INVALID` |
| `GET` | `/api/auth/me` | Auth | — | `200` `{ user }` (never includes `passwordHash`); `401 UNAUTHORIZED` |

### Events & Search
| Method | Endpoint | Auth / CSRF | Request / Query | Responses & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | `?page=1&limit=12&sortBy=eventDate&sortOrder=asc` | `200` Paginated upcoming active events (`eventDate > now`, `status = ACTIVE`) |
| `GET` | `/api/events/search` | Public | `?q=&name=&venue=&category=&startDate=&endDate=&minPrice=&maxPrice=&page=1&limit=12&sortBy=eventDate&sortOrder=asc` | `200` Filtered upcoming active events; `400 VALIDATION_ERROR` if `minPrice > maxPrice` or `startDate > endDate` |
| `GET` | `/api/events/:id` | Public | — | `200` Single event; `400` invalid UUID; `404 EVENT_NOT_FOUND` |
| `GET` | `/api/events/admin/all` | `ADMIN` | `?page=1&limit=20` | `200` All events (including past & `ARCHIVED`); `401`, `403 FORBIDDEN` |
| `GET` | `/api/events/:id/bookings` | `ADMIN` | — | `200` Event seat summary (`totalSeats`, `availableSeats`, `bookedSeats`) + attendee bookings list; `403`, `404` |
| `POST` | `/api/events` | `ADMIN` + CSRF | `{ eventCode, name, description, venue, category, eventDate, ticketPrice, totalSeats }` | `201` Created event (`availableSeats = totalSeats`); `400 INVALID_EVENT_DATE`, `403`, `409 DUPLICATE_EVENT_CODE` |
| `PUT` | `/api/events/:id` | `ADMIN` + CSRF | Partial/full updatable fields | `200` Updated event; `409 DUPLICATE_EVENT_CODE`, `409 SEATS_BELOW_CONFIRMED` |
| `DELETE` | `/api/events/:id` | `ADMIN` + CSRF | — | `200` `{ id, action: "ARCHIVED" \| "DELETED" }` (archives if bookings exist to preserve history) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` + CSRF | `{ seats }` (whole int `>= 1`) | `200` Atomically increments `totalSeats` & `availableSeats`; `409 EVENT_ARCHIVED` |

### Ticket Booking, History & Cancellation
| Method | Endpoint | Auth / CSRF | Headers / Body | Responses & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | Auth + CSRF (Rate-limited) | Optional `Idempotency-Key`, Body `{ tickets }` (int `>= 1`) | `201` Confirmed booking (or `200`/`201` replay with `Idempotency-Replayed: true`); `400 EVENT_ALREADY_STARTED`, `409 INSUFFICIENT_SEATS`, `409 EVENT_ARCHIVED`, `409 IDEMPOTENCY_CONFLICT` |
| `GET` | `/api/bookings/me` | Auth | `?page=1&limit=20` | `200` Authenticated user's bookings with `unitPrice`/`totalPrice` snapshots & `canCancel` flag |
| `POST` | `/api/bookings/:id/cancel` | Auth + CSRF | — | `200` Cancelled booking (atomically restores seats once); `400 EVENT_ALREADY_STARTED`, `403 NOT_BOOKING_OWNER`, `409 BOOKING_ALREADY_CANCELLED` |

### Organizer Users Directory
| Method | Endpoint | Auth | Query | Responses & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/users` | `ADMIN` | `?page=1&limit=25` | `200` Paginated registered users (`id`, `name`, `email`, `role`, `createdAt`, `confirmedBookingsCount`, `totalTicketsBooked`; never exposes `passwordHash`); `401`, `403` |

---

## Database Architecture & Invariants

See [docs/database-diagram.md](docs/database-diagram.md), [backend/prisma/schema.prisma](backend/prisma/schema.prisma), and [backend/prisma/migrations/20261212000000_init/migration.sql](backend/prisma/migrations/20261212000000_init/migration.sql).

- **Seat Conservation Invariant**: `total_seats = available_seats + SUM(ticket_count WHERE status = 'CONFIRMED')`
- **PostgreSQL `CHECK` Constraints**:
  - `events`: `available_seats >= 0`, `total_seats >= 0`, `available_seats <= total_seats`, `ticket_price >= 0`
  - `bookings`: `ticket_count >= 1`, `unit_price >= 0`, `total_price >= 0`
- **Concurrency & Idempotency**:
  - Ticket booking and cancellation acquire `SELECT ... FOR UPDATE` row locks inside Prisma `$transaction` blocks.
  - `idempotency_records` uses `UNIQUE (user_id, idempotency_key)` + `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` so concurrent duplicate keys serialize safely and mismatched payloads raise `409 IDEMPOTENCY_CONFLICT`.
- **Architecture Decision Records**: [docs/adr/](docs/adr/) (`001`–`008`).

---

## Project Structure

```text
├── backend/
│   ├── prisma/
│   │   ├── migrations/        # SQL migrations including PostgreSQL CHECK constraints & indexes
│   │   ├── schema.prisma      # Users, Events, Bookings, IdempotencyRecords
│   │   └── seed.ts            # Idempotent ADMIN user + 4 future 2027 sample events
│   ├── scripts/               # k6 concurrent booking verification script
│   ├── src/
│   │   ├── config/            # Zod-validated env configuration
│   │   ├── docs/              # OpenAPI 3.1 specification
│   │   ├── middleware/        # Auth, RBAC, CSRF, Zod validation, rate limits, correlation ID, error handler
│   │   ├── modules/           # Modular monolith: admin, auth, bookings, events, health
│   │   ├── shared/            # Money (bigint), Clock, AppError, logger, prisma, http helpers
│   │   ├── app.ts             # Express composition root
│   │   └── server.ts          # HTTP server + SIGTERM/SIGINT graceful shutdown
│   └── tests/
│       ├── unit/              # 13 unit & fast-check property test files (44 tests)
│       └── integration/       # 5 real Neon PostgreSQL integration/concurrency suites (11 tests)
├── frontend/
│   ├── e2e/                   # Playwright desktop & mobile E2E tests (4 tests)
│   ├── src/
│   │   ├── design-system/     # Button, Input, Select, Textarea, Badge, Modal, Skeleton, Alert, EmptyState
│   │   ├── features/          # admin, auth, bookings, events
│   │   ├── lib/               # apiClient (CSRF + Idempotency-Key), formatters, queryClient, types
│   │   └── pages/             # Discovery, EventDetails, Login, Register, MyBookings, AdminEventsPage
│   └── tests/                 # Vitest + React Testing Library + axe-core tests (11 tests)
├── docs/                      # ADRs (001-008), ERD, traceability matrix, OpenAPI JSON, test report
├── prompts/                   # Unedited exported AI session transcript (redacted credentials/paths)
├── screenshots/               # Captured desktop & mobile UI screenshots
└── .github/workflows/ci.yml   # GitHub Actions CI pipeline
```

---

## Screenshots

| View | Screenshot |
| :--- | :--- |
| **Event Discovery (Desktop)** | ![Event Discovery Desktop](screenshots/01-discovery-desktop.png) |
| **Event Details & Booking Confirmation** | ![Event Details & Booking](screenshots/02-event-details-booking.png) |
| **My Bookings & Cancellation** | ![My Bookings](screenshots/03-my-bookings.png) |
| **Organizer Box Office Dashboard** | ![Box Office Dashboard](screenshots/04-admin-console.png) |
| **Event Discovery (Mobile)** | ![Event Discovery Mobile](screenshots/05-discovery-mobile.png) |

---

## Local Development Setup

### Prerequisites
- **Node.js 22+** (verified on Node `v24.8.0`)
- **PostgreSQL 16+** (Neon Cloud PostgreSQL or `docker compose up -d`)

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
cp .env.example .env.test
# Configure DATABASE_URL, DIRECT_URL, TEST_DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD

npm install
npm run prisma:generate
npm run prisma:migrate:deploy
npm run db:seed
npm run dev
```
The API runs at `http://localhost:4000` (Swagger UI at `http://localhost:4000/api/docs`).

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The Vite SPA runs at `http://localhost:5173` and proxies `/api` to `http://localhost:4000`.

**Demo Organizer Account (seeded by `db:seed` and shown on `/login`):**
- Email: `admin@venuro.local`
- Password: `VenuroAdmin123!`

---

## Testing & Coverage

```bash
# Backend (from backend/)
npm run format:check
npm run lint
npm run typecheck
npm run test:unit           # 13 files, 44 unit & property tests passing
npm run test:coverage       # 18 files, 55 unit + Neon PostgreSQL integration tests passing (85.82% stmts/lines)
npm run build

# Frontend (from frontend/)
npm run format:check
npm run lint
npm run typecheck
npm run test                # 2 files, 11 RTL + axe-core tests passing
npm run test:coverage       # 79.24% stmts/lines coverage
npm run build
npm run test:e2e            # 4/4 Playwright E2E tests passing (desktop & mobile)
```

Full module-by-module metrics are documented in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

---

## Deployment Guide

1. **PostgreSQL (Neon)**: Provision a Neon project and copy both the pooled `DATABASE_URL` and direct `DIRECT_URL`.
2. **Backend (Render / Railway)**:
   - Root Directory: `backend`
   - Build Command: `npm ci --include=dev && npm run prisma:generate && npm run build`
   - Release / Pre-Deploy Command: `npm run prisma:migrate:deploy`
   - Start Command: `npm start` (`node dist/server.js`)
   - Environment Variables: `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CORS_ORIGIN=https://<your-vercel-domain>`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. **Frontend (Vercel)**:
   - Root Directory: `frontend`
   - Build Command: `npm run build`, Output Directory: `dist`
   - Environment Variable: `VITE_API_URL=https://<your-api-domain>/api`

---

## Known Limitations

- Cloud production hosting (Render/Railway + Vercel) is configured and documented above, while live full-stack execution and E2E verification were run locally against **Neon Cloud PostgreSQL** (`localhost:4000` + `localhost:5173`).
- Optional Stryker mutation testing and live `k6` load execution were not run locally (a ready-to-run `k6` script is provided in [backend/scripts/k6-booking-load.js](backend/scripts/k6-booking-load.js)).

---

## My AI Usage

- **Tools Used**: Antigravity AI coding assistant (powered by Gemini).
- **How AI Was Used**: Assisted with Phase 1 domain & traceability analysis, scaffolding the separated `backend/` and `frontend/` TypeScript projects, authoring Prisma SQL migrations with `CHECK` constraints, writing Red-Green-Refactor unit/property/integration/RTL/Playwright tests, implementing modular Express APIs and editorial React UI components, and maintaining ADRs and OpenAPI documentation. Complete unedited session logs (with credentials and local paths redacted) are preserved in [prompts/antigravity-session-transcript.jsonl](prompts/antigravity-session-transcript.jsonl).
- **Review & Validation**: Every generated module was verified using strict TypeScript (`tsc --noEmit` / `tsc -b`), ESLint, Prettier, Vitest + `fast-check`, live Neon PostgreSQL concurrency & integration tests (`55/55`), React Testing Library + `axe-core` (`11/11`), and Playwright E2E (`4/4`). Real bugs caught and fixed during verification included Prisma `$queryRaw` schema isolation (`?schema=venuro_test`), Prisma `maxWait` transaction timeouts (`P2028`) under Neon WAN concurrency, production `dist/server.js` build output path (`tsconfig.build.json`), and E2E timing/locator issues.
- **Impact on Workflow**: Accelerated boilerplate, test authoring, and documentation while keeping architectural control human-directed.
- **Human Engineering Judgment**: Applied to choosing a separated `backend/` + `frontend/` structure over a monorepo, enforcing `bigint` minor-unit money arithmetic, designing `HttpOnly` JWT + double-submit CSRF protection, insisting on real Neon PostgreSQL concurrency verification, and enforcing truthful reporting of verified vs. pending items.
