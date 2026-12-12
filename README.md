# Venuro — Production-Grade Event Ticket Booking Platform

**Venuro** is a full-stack Event Ticket Booking platform built around **PostgreSQL transactional seat invariants**, **pessimistic row locking (`SELECT ... FOR UPDATE`)**, **database-backed idempotency**, **Red-Green-Refactor TDD**, and an editorial React box-office experience.

- **Live Frontend (Vercel)**: https://venuro-delta.vercel.app/
- **Live Backend API (Render)**: https://venuro.onrender.com
- **Interactive Swagger / OpenAPI Docs**: https://venuro.onrender.com/api/docs

---

## Table of Contents

1. [Core & Beyond-Baseline Features](#core--beyond-baseline-features)
2. [Technology Stack](#technology-stack)
3. [Testing & Verification Breakdown (70 Automated Tests)](#testing--verification-breakdown-70-automated-tests)
4. [Backend REST API Reference](#backend-rest-api-reference)
5. [Database Architecture & Invariants](#database-architecture--invariants)
6. [Project Structure](#project-structure)
7. [Screenshots](#screenshots)
8. [Local Development Setup](#local-development-setup)
9. [Deployment Guide](#deployment-guide)
10. [Engineering Documentation](#engineering-documentation)
11. [My AI Usage](#my-ai-usage)

---

## Core & Beyond-Baseline Features

### 1. Core Platform Capabilities (Mapped to Tech Stack)
| Feature Domain | Implemented Behavior | Primary Technologies Used |
| :--- | :--- | :--- |
| **Authentication, RBAC & Session Security** | Registration (`USER` role fixed, client `role` mass-assignment rejected), login, logout, Argon2id hashing, HS256 JWT stored in `HttpOnly` cookie, double-submit `X-CSRF-Token` validation, auth rate limiting, idempotent `ADMIN` seed | Express, `argon2`, `jsonwebtoken`, `cookie-parser`, Zod `.strict()`, Helmet, React Hook Form |
| **Event Discovery & Multi-Criteria Search** | Upcoming active listings, live search across keyword, name, venue, category, date window, and min/max price, deterministic sorting, pagination, quick-date filters, and 503-resilient editorial UI | Express, Prisma ORM, PostgreSQL composite indexes, React 19, TanStack Query v5, Tailwind CSS v4 |
| **Atomic Ticket Booking** | Whole-number ticket reservations, past/sold-out/archived guards, `SELECT ... FOR UPDATE` row locking, immutable `unitPrice` & `totalPrice` snapshots in minor units (`bigint`), unique booking reference generation | Prisma `$transaction`, PostgreSQL `CHECK` constraints, `bigint` `Money`, Zod, Lucide React |
| **Booking Ledger & Single-Restore Cancellation** | Owner-scoped booking history (`/bookings`), cancellation allowed only before event start and once per booking, concurrent double-cancellation protection | Prisma `$transaction`, `SELECT ... FOR UPDATE`, React Router v7, TanStack Query invalidation |
| **Organizer Box Office Console (`/admin`)** | Create/update events, atomic seat increments (`add-seats`), booking-preserving `ARCHIVED` soft-delete, **Users Directory** (`GET /api/admin/users` without `passwordHash`), **Per-Event Attendee Bookings Modal** (`GET /api/events/:id/bookings`), home quick-access bar, demo organizer credentials card on `/login` | Express RBAC (`requireAdmin`), Prisma aggregations, lazy-loaded React route (`AdminEventsPage`), Tailwind CSS |

### 2. Extra Engineering & Production Craft Implemented
Beyond standard REST CRUD, Venuro includes production reliability, testing, and DevOps safeguards:
- **End-to-End Cross-Viewport Testing (Playwright)**: Automated full-stack browser journeys verified across **Desktop Chrome** and **Mobile Pixel 7** viewports (`frontend/e2e/booking-flow.spec.ts`).
- **Property-Based Testing (`fast-check`)**: Generative invariant checks proving `Money` minor-unit arithmetic precision and seat-conservation boundaries across randomized inputs.
- **Automated Accessibility Auditing (`axe-core`)**: Accessibility rules asserted inside React Testing Library UI suites alongside keyboard-navigable modals, semantic landmarks, and focus states.
- **Database-Backed Idempotency (`Idempotency-Key`)**: SHA-256 request-body fingerprinting backed by `idempotency_records` (`UNIQUE (user_id, idempotency_key)` + `ON CONFLICT`) returning cached bookings with `Idempotency-Replayed: true` on safe retries and `409 IDEMPOTENCY_CONFLICT` on mismatched payloads.
- **Exact Minor-Unit Monetary Arithmetic**: Zero IEEE-754 floating-point math (`19.99 * 3 = 59.97` computed strictly in integer cents using TypeScript `bigint` + PostgreSQL `NUMERIC(10, 2)`).
- **Deterministic `Clock` Abstraction**: Injectable UTC clock interface (`SystemClock` in production, `FixedClock` in unit/integration tests) for reliable time-cutoff validation.
- **Containerized Local DB & CI Service Pipeline**: [docker-compose.yml](docker-compose.yml) (`postgres:16-alpine` with healthcheck) + GitHub Actions CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) running against a live PostgreSQL 16 service container.
- **Interactive OpenAPI 3.1 Documentation**: Live Swagger UI at `/api/docs` and machine-readable specification at `/api/docs.json` ([docs/openapi.json](docs/openapi.json)).
- **Structured Observability & Readiness Probes**: `pino` JSON logs with `X-Correlation-Id` request tracing, automatic redaction of `password`, `token`, `cookie`, and `authorization` headers, `/api/health`, `/api/ready` (`SELECT 1`), and `SIGTERM`/`SIGINT` graceful shutdown.
- **Load-Testing Harness**: Ready-to-run `k6` concurrent booking verification script ([backend/scripts/k6-booking-load.js](backend/scripts/k6-booking-load.js)).

---

## Technology Stack

### Frontend (`frontend/`)
| Technology | Version / Usage | Purpose |
| :--- | :--- | :--- |
| **React + TypeScript** | React `19`, TS Strict (`strict`, `noUncheckedIndexedAccess`) | Modular feature UI (`auth`, `events`, `bookings`, `admin`) + design system |
| **Vite** | Vite `6` | Dev proxy (`/api`), route-level code splitting (`AdminEventsPage`), Vercel SPA routing |
| **Tailwind CSS** | v4 (`@tailwindcss/vite`) | Custom editorial palette (`#FAF8F5` alabaster, `#141413` ink, `#C84B31` accent) & typography |
| **React Router** | v7 | Client routing, protected routes, URL-synced Box Office tabs (`?tab=events\|users`) |
| **TanStack Query** | v5 | Server-state caching, loading/error states, targeted invalidation on booking/cancel/admin writes |
| **React Hook Form + Zod** | RHF `7` + Zod `3` | Accessible client validation synchronized with backend contracts |
| **Lucide React** | Icons | Consistent stroke iconography across desktop and mobile |
| **Vitest + RTL + `axe-core`** | Component & a11y testing | Interactive form, guard, state, and WCAG accessibility verification |
| **Playwright** | `desktop-chromium` & `Pixel 7` | Full-stack E2E browser journeys |

### Backend (`backend/`)
| Technology | Version / Usage | Purpose |
| :--- | :--- | :--- |
| **Node.js + Express.js** | Node `22+`, Express `4` | Modular monolith (`routes → controllers → services → repositories`) |
| **TypeScript** | Strict mode | Compile-time safety across domain models, controllers, and middleware |
| **Prisma ORM + PostgreSQL** | Prisma `6` + Neon Cloud PG `16` | Migrations, `CHECK` constraints, indexes, and interactive `$transaction` row locks |
| **Argon2 + `jsonwebtoken`** | `argon2id` + HS256 JWT | Memory-hard password hashing and `HttpOnly` cookie session tokens |
| **Zod** | Schema validation | Request/query/env validation (`.strict()` + cross-field `COOKIE_SAME_SITE=none` check) |
| **Helmet, `cors`, `cookie-parser`, `express-rate-limit`** | Security middleware | Security headers, origin allowlist (`403 CORS_FORBIDDEN`), double-submit CSRF, rate limiting |
| **Pino + `pino-http`** | Structured logger | Request timing, correlation IDs, and sensitive field redaction |
| **Swagger UI (`swagger-ui-express`)** | OpenAPI `3.1.0` | Live interactive API reference at `/api/docs` |
| **Vitest + Supertest + `fast-check`** | Automated testing | Unit, property-based, and concurrent Neon PostgreSQL integration suites |

### Engineering & DevOps Tooling
- **GitHub Actions CI**: [.github/workflows/ci.yml](.github/workflows/ci.yml) (formatting, ESLint, `tsc`, unit + PG integration tests, coverage gates, production builds).
- **Docker Compose**: [docker-compose.yml](docker-compose.yml) (`postgres:16-alpine` for local offline database runs alongside Neon Cloud PostgreSQL).
- **Code Quality**: ESLint v9 flat config + Prettier across `backend/` and `frontend/`.
- **Cloud Hosting**: Neon PostgreSQL (database), Render (backend API), Vercel (frontend SPA with [frontend/vercel.json](frontend/vercel.json)).

---

## Testing & Verification Breakdown (70 Automated Tests)

All suites follow Red-Green-Refactor discipline with **70 / 70 tests passing across 21 test files**:

### Summary by Test Layer
| Test Layer | Framework / Environment | Files | Passed | Failed | Skipped | Verified Coverage / Scope |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| **Backend Unit & Property-Based** | Vitest + `fast-check` | 13 | **45** | 0 | 0 | Domain math (`Money`), `Clock`, errors, env validation, Pino redaction, auth crypto/JWT, Zod schemas, services, middleware, Express app |
| **Backend Real PostgreSQL Integration & Concurrency** | Vitest + Supertest + Neon Cloud PostgreSQL | 5 | **10** | 0 | 0 | Auth/RBAC, search/archival, **concurrent 5-seat race**, **concurrent `Idempotency-Key`**, **concurrent double-cancel**, price snapshots, admin insights |
| **Backend Subtotal (`npm run test:coverage`)** | — | **18** | **55** | **0** | **0** | **85.82%** stmts/lines, **77.71%** branches, **86.48%** functions |
| **Frontend Component, Form & Accessibility** | Vitest + React Testing Library + `axe-core` | 2 | **11** | 0 | 0 | **79.24%** stmts/lines, **64.95%** branches, **61.26%** functions |
| **End-to-End Browser Tests** | Playwright (`Desktop Chrome` + `Pixel 7` Mobile) | 1 | **4** | 0 | 0 | Full visitor booking/cancel + organizer console flows against live API & PostgreSQL |
| **Grand Total** | — | **21** | **70** | **0** | **0** | — |

### Feature-to-Test Case Traceability Overview
| Feature Area | Key Scenarios Verified | Backend Unit/Prop | Backend PG Integration | Frontend RTL/`axe` | Playwright E2E | Total |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Domain Core (`Money`, `Clock`, `Errors`, `Env`, `Logger`)** | `bigint` cents precision, `fast-check` properties, UTC clocks, typed `AppError`, `COOKIE_SAME_SITE=none` env rule, Pino redaction | 13 | — | — | — | **13** |
| **Authentication, RBAC & CSRF** | Argon2id hashing, JWT expiry/tampering, role escalation blocked, `HttpOnly` cookie, CSRF `403`, admin seed, rate/DB error mapping | 13 | 2 | 2 | — | **17** |
| **Events, Search & Archival** | Validation, multi-filter search, price/date ranges, pagination, duplicate `eventCode`, atomic `add-seats`, booking-preserving archival | 8 | 2 | 3 | — | **13** |
| **Booking, Concurrency & Idempotency** | Exact decimal checkout, past/sold-out guards, `fast-check` seat bounds, concurrent 5-seat oversell test, concurrent `Idempotency-Key` replay/conflict, price snapshot | 7 | 3 | 2 | — | **12** |
| **My Bookings & Atomic Cancellation** | Owner check, event-start cutoff, concurrent double-cancellation single restore, UI cancel modal | 1 | 1 | 1 | — | **3** |
| **Organizer Box Office Console** | `GET /api/admin/users` (no `passwordHash`), `GET /api/events/:id/bookings` seat summary + roster, UI tabs & quick-access bar | — | 2 | 3 | — | **5** |
| **Observability & OpenAPI** | `/api/health`, `/api/ready`, `/api/docs.json` OpenAPI `3.1.0`, Helmet, `X-Correlation-Id`, `404` handler | 3 | — | — | — | **3** |
| **Full-Stack Browser Journeys** | Register → Discover → Book → Cancel & Organizer sign-in → Box Office Dashboard (Desktop + Mobile) | — | — | — | 4 | **4** |
| **Total** | — | **45** | **10** | **11** | **4** | **70** |

### Running Tests Locally
```bash
# Backend (inside backend/)
npm run format:check
npm run lint
npm run typecheck
npm run test:unit           # 13 files, 45 unit & property-based tests
npm run test:coverage       # 18 files, 55 unit + Neon PostgreSQL integration tests (85.82% lines)
npm run build

# Frontend (inside frontend/)
npm run format:check
npm run lint
npm run typecheck
npm run test                # 2 files, 11 RTL + axe-core tests
npm run test:coverage       # 79.24% lines
npm run build
npm run test:e2e            # 4/4 Playwright E2E tests (Desktop Chrome & Pixel 7)
```

Detailed per-file metrics are recorded in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

---

## Backend REST API Reference

Base URL: `/api` · Response Envelope: `{ "success": true, "data": ..., "meta"?: ... }` or `{ "success": false, "error": { "code", "message", "details"?, "correlationId"? } }`.

### Health & Documentation
| Method | Endpoint | Auth | Description | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Liveness probe | `200` `{ status: "ok", timestamp }` |
| `GET` | `/api/ready` | Public | Readiness probe (`SELECT 1` on PostgreSQL) | `200` `{ status: "ready", db: "up" }`, `503 DB_UNAVAILABLE` |
| `GET` | `/api/docs` | Public | Interactive Swagger UI | `200` HTML |
| `GET` | `/api/docs.json` | Public | OpenAPI `3.1.0` specification | `200` JSON ([docs/openapi.json](docs/openapi.json)) |

### Authentication & Session
| Method | Endpoint | Auth / CSRF | Request Body | Responses & Business Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/csrf` | Public | — | `200` `{ csrfToken }` + sets `csrf_token` cookie |
| `POST` | `/api/auth/register` | Public (Rate-limited) | `{ name, email, password }` | `201` User (`role: "USER"` fixed) + `HttpOnly` `auth_token` + `csrf_token`; `400 VALIDATION_ERROR`; `409 EMAIL_EXISTS` |
| `POST` | `/api/auth/login` | Public (Rate-limited) | `{ email, password }` | `200` User + sets session cookies; `401 INVALID_CREDENTIALS` |
| `POST` | `/api/auth/logout` | Auth + CSRF | — | `200` `{ loggedOut: true }` (clears cookies); `401`, `403 CSRF_INVALID` |
| `GET` | `/api/auth/me` | Auth | — | `200` `{ user }` (excludes `passwordHash`); `401 UNAUTHORIZED` |

### Events, Search & Organizer Seat Management
| Method | Endpoint | Auth / CSRF | Request / Query | Responses & Business Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | `?page=1&limit=12&sortBy=eventDate&sortOrder=asc` | `200` Paginated upcoming active events (`eventDate > now`, `status = ACTIVE`) |
| `GET` | `/api/events/search` | Public | `?q=&name=&venue=&category=&startDate=&endDate=&minPrice=&maxPrice=&page=1&limit=12&sortBy=eventDate&sortOrder=asc` | `200` Filtered upcoming active events; `400` if `minPrice > maxPrice` or `startDate > endDate` |
| `GET` | `/api/events/:id` | Public | — | `200` Event details; `400` invalid UUID; `404 EVENT_NOT_FOUND` |
| `GET` | `/api/events/admin/all` | `ADMIN` | `?page=1&limit=20` | `200` All events (including past & `ARCHIVED`); `401`, `403 FORBIDDEN` |
| `GET` | `/api/events/:id/bookings` | `ADMIN` | — | `200` Seat summary (`totalSeats`, `availableSeats`, `bookedSeats`) + attendee booking roster; `403`, `404` |
| `POST` | `/api/events` | `ADMIN` + CSRF | `{ eventCode, name, description, venue, category, eventDate, ticketPrice, totalSeats }` | `201` Event (`availableSeats = totalSeats`); `400 INVALID_EVENT_DATE`, `403`, `409 DUPLICATE_EVENT_CODE` |
| `PUT` | `/api/events/:id` | `ADMIN` + CSRF | Partial/full updatable fields | `200` Updated event; `409 DUPLICATE_EVENT_CODE`, `409 SEATS_BELOW_CONFIRMED` |
| `DELETE` | `/api/events/:id` | `ADMIN` + CSRF | — | `200` `{ id, action: "ARCHIVED" \| "DELETED" }` (archives when historical bookings exist) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` + CSRF | `{ seats }` (int `>= 1`) | `200` Atomically increments `totalSeats` & `availableSeats`; `409 EVENT_ARCHIVED` |

### Ticket Booking, History & Cancellation
| Method | Endpoint | Auth / CSRF | Headers / Body | Responses & Business Rules |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | Auth + CSRF (Rate-limited) | Optional `Idempotency-Key`, Body `{ tickets }` (int `>= 1`) | `201` Confirmed booking (or replay with `Idempotency-Replayed: true`); `400 EVENT_ALREADY_STARTED`, `409 INSUFFICIENT_SEATS`, `409 EVENT_ARCHIVED`, `409 IDEMPOTENCY_CONFLICT` |
| `GET` | `/api/bookings/me` | Auth | `?page=1&limit=20` | `200` Authenticated user's bookings with `unitPrice`/`totalPrice` snapshots & `canCancel` flag |
| `POST` | `/api/bookings/:id/cancel` | Auth + CSRF | — | `200` Cancelled booking (restores seats once); `400 EVENT_ALREADY_STARTED`, `403 NOT_BOOKING_OWNER`, `409 BOOKING_ALREADY_CANCELLED` |

### Organizer Users Directory
| Method | Endpoint | Auth | Query | Responses & Business Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/users` | `ADMIN` | `?page=1&limit=25` | `200` Paginated registered users (`id`, `name`, `email`, `role`, `createdAt`, `confirmedBookingsCount`, `totalTicketsBooked`; never exposes `passwordHash`); `401`, `403` |

---

## Database Architecture & Invariants

See [docs/database-diagram.md](docs/database-diagram.md), [backend/prisma/schema.prisma](backend/prisma/schema.prisma), and [backend/prisma/migrations/20261212000000_init/migration.sql](backend/prisma/migrations/20261212000000_init/migration.sql).

- **Seat Conservation Invariant**: `total_seats = available_seats + SUM(ticket_count WHERE status = 'CONFIRMED')`
- **PostgreSQL `CHECK` Constraints**:
  - `events`: `available_seats >= 0`, `total_seats >= 0`, `available_seats <= total_seats`, `ticket_price >= 0`
  - `bookings`: `ticket_count >= 1`, `unit_price >= 0`, `total_price >= 0`
- **Concurrency & Idempotency Guarantees**:
  - Booking and cancellation acquire `SELECT ... FOR UPDATE` row locks inside Prisma `$transaction` blocks.
  - `idempotency_records` uses `UNIQUE (user_id, idempotency_key)` + `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` so concurrent duplicate keys serialize cleanly and payload changes return `409 IDEMPOTENCY_CONFLICT`.

---

## Project Structure

```text
├── backend/
│   ├── prisma/
│   │   ├── migrations/        # PostgreSQL migrations with CHECK constraints & indexes
│   │   ├── schema.prisma      # Users, Events, Bookings, IdempotencyRecords
│   │   └── seed.ts            # Idempotent ADMIN user + sample upcoming events
│   ├── scripts/               # k6 concurrent booking verification script
│   ├── src/
│   │   ├── config/            # Zod-validated env configuration
│   │   ├── docs/              # OpenAPI 3.1.0 specification
│   │   ├── middleware/        # Auth, RBAC, CSRF, Zod validation, rate limits, correlation ID, error handler
│   │   ├── modules/           # Modular monolith: admin, auth, bookings, events, health
│   │   ├── shared/            # Money (bigint), Clock, AppError, logger, prisma, http helpers
│   │   ├── app.ts             # Express composition root
│   │   └── server.ts          # HTTP server + SIGTERM/SIGINT graceful shutdown
│   └── tests/
│       ├── unit/              # 13 unit & fast-check property test files (45 tests)
│       └── integration/       # 5 Neon PostgreSQL integration & concurrency suites (10 tests)
├── frontend/
│   ├── e2e/                   # Playwright desktop & mobile E2E tests (4 tests)
│   ├── src/
│   │   ├── design-system/     # Button, Input, Select, Textarea, Badge, Modal, Skeleton, Alert, EmptyState
│   │   ├── features/          # admin, auth, bookings, events
│   │   ├── lib/               # apiClient (CSRF + Idempotency-Key), formatters, queryClient, types
│   │   └── pages/             # Discovery, EventDetails, Login, Register, MyBookings, AdminEventsPage
│   ├── tests/                 # Vitest + React Testing Library + axe-core tests (11 tests)
│   └── vercel.json            # SPA fallback rewrites for client-side routes
├── docs/                      # ADRs (001-008), ERD, traceability matrix, OpenAPI JSON, test report
├── prompts/                   # Exported AI session log & prompt documentation
├── screenshots/               # Desktop & mobile UI screenshots
├── docker-compose.yml         # Local PostgreSQL 16 service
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

**Demo Organizer Credentials (seeded by `db:seed` and displayed on `/login`):**
- Email: `admin@venuro.local`
- Password: `VenuroAdmin123!`

---

## Deployment Guide

1. **PostgreSQL (Neon)**: Provision a Neon project and copy both the pooled `DATABASE_URL` and direct `DIRECT_URL`.
2. **Backend (Render / Railway)**:
   - **Root Directory**: `backend`
   - **Build Command**: `npm ci --include=dev && npm run prisma:generate && npm run build`
   - **Start Command**: `npm run prisma:migrate:deploy && npm start` *(or move `prisma:migrate:deploy` to Pre-Deploy Command if your plan supports it)*
   - **Environment Variables**: `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CORS_ORIGIN=https://venuro-delta.vercel.app`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. **Frontend (Vercel)**:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm ci --include=dev && npm run build`
   - **Output Directory**: `dist`
   - **Environment Variable**: `VITE_API_URL=https://venuro.onrender.com/api`

---

## Engineering Documentation

- [Architecture Decision Records (ADR 001–008)](docs/adr/)
- [Requirements Traceability Matrix](docs/requirements-traceability.md)
- [Database ER Diagram & Constraints](docs/database-diagram.md)
- [OpenAPI 3.1 Specification JSON](docs/openapi.json)
- [Test Execution Report](docs/TEST_REPORT.md)
- [Self-Review Notes](docs/reviews/)

---

## Known Limitations

- Optional Stryker mutation testing and live `k6` load runs were not executed against the cloud deployment (a ready-to-run script is available at [backend/scripts/k6-booking-load.js](backend/scripts/k6-booking-load.js)).
- Cross-origin `HttpOnly` cookies between `vercel.app` and `onrender.com` rely on `SameSite=None; Secure`; browsers configured to block all third-party cookies require either a shared custom domain or an `/api/*` reverse proxy rewrite.
- Frontend `axe-core` tests execute in `jsdom` (which does not implement `HTMLCanvasElement.getContext` pixel contrast checks); visual contrast is verified via design tokens and Playwright browser rendering.

---

## My AI Usage

Venuro was built with a **human-led engineering workflow** using AI (Antigravity / Gemini) as a targeted productivity assistant rather than a black-box generator:

- **Where Human Engineering Led**:
  - Defined the separated `backend/` + `frontend/` TypeScript architecture, domain boundaries, and REST contracts.
  - Specified the core business and database invariants: strict seat-conservation `CHECK` constraints, `bigint` minor-unit monetary math, pessimistic `SELECT ... FOR UPDATE` row locking, idempotency conflict semantics, `HttpOnly` JWT + CSRF authentication flow, and booking-preserving `ARCHIVED` deletion.
  - Reviewed all generated code, verified database queries and concurrency behavior directly against live **Neon Cloud PostgreSQL**, directed UX refinements (Box Office navigation, attendee bookings visibility, login quick-fill), and managed Git history, environment configuration, and live Render/Vercel deployment.
- **Where AI Assisted**:
  - Accelerated repetitive boilerplate and test scaffolding across Red-Green-Refactor unit, property-based (`fast-check`), integration, React Testing Library (`axe-core`), and Playwright E2E test suites.
  - Assisted in building and styling the editorial frontend UI components, responsive layouts, and design-system primitives.
  - Helped troubleshoot configuration and runtime edge cases—such as Prisma schema isolation during tests, transaction wait timeouts (`P2028`) under Neon WAN concurrency, TypeScript `moduleResolution` compatibility (`TS5108`), and production CORS/cookie validation—and drafted structured documentation (ADRs, OpenAPI spec, and test summaries).
- **Verification & Transparency**:
  - Every AI-assisted output was reviewed against strict TypeScript, ESLint, Prettier, 70 automated tests, and manual live-environment verification.
  - The complete unedited AI session transcript (with credentials and sensitive local paths redacted) and prompt engineering notes are included in [prompts/antigravity-session-transcript.jsonl](prompts/antigravity-session-transcript.jsonl) and [prompts/README.md](prompts/README.md).
