# Venuro — Test Execution Report

## 1. Unified Test Suite Summary (70 / 70 Passing)

| Suite | Command | Framework | Files | Passed | Failed | Skipped | Observed Coverage |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| **Backend Unit, Property & Neon PostgreSQL Integration** | `npm run test:coverage` (`vitest.integration.config.ts`) | Vitest + Supertest + `fast-check` + Neon PostgreSQL | 18 | 55 | 0 | 0 | **85.82%** stmts/lines, **77.71%** branches, **86.48%** funcs |
| **Frontend Component, Form & Accessibility** | `npm run test:coverage` | Vitest + React Testing Library + `axe-core` | 2 | 11 | 0 | 0 | **79.24%** stmts/lines, **64.95%** branches, **61.26%** funcs |
| **Full-Stack E2E (Desktop & Mobile)** | `npm run test:e2e` | Playwright (`desktop-chromium` + `mobile-chromium`) | 1 | 4 | 0 | 0 | Verified against live API (`localhost:4000`) + Neon + Vite (`localhost:5173`) |
| **Total** | — | — | **21** | **70** | **0** | **0** | — |

## 2. Backend Module Coverage (`npm run test:coverage`)

| Module | Stmts / Lines | Branches | Functions |
| :--- | ---: | ---: | ---: |
| `src/app.ts` | 99.12% | 75.00% | 100.00% |
| `src/modules/health` | 100.00% | 100.00% | 100.00% |
| `src/modules/admin` | 98.11% | 87.50% | 100.00% |
| `src/modules/bookings` | 96.28% | 81.42% | 100.00% |
| `src/shared` | 92.03% | 83.63% | 96.29% |
| `src/modules/auth` | 81.02% | 91.89% | 80.00% |
| `src/modules/events` | 80.32% | 62.50% | 75.00% |
| `src/config` | 79.41% | 100.00% | 33.33% |
| `src/middleware` | 67.61% | 74.50% | 90.90% |

## 3. Test File Breakdown

### Backend (`backend/tests/`)
- `unit/money.test.ts` — 5 tests (exact `bigint` minor-unit arithmetic + `fast-check` property tests)
- `unit/clock.test.ts` — 3 tests (UTC `FixedClock` & `SystemClock`)
- `unit/errors.test.ts` — 2 tests (domain `AppError` hierarchy)
- `unit/env.test.ts` — 2 tests (Zod environment validation)
- `unit/logger.test.ts` — 1 test (Pino sensitive-data redaction)
- `unit/auth.unit.test.ts` — 4 tests (Argon2id hashing, HS256 JWT expiry/tampering, strict schema role guard)
- `unit/auth.service.test.ts` — 3 tests (registration, duplicate conflict, login verification)
- `unit/events.unit.test.ts` — 4 tests (event creation, update, search filter, `add-seats` schemas)
- `unit/events.service.test.ts` — 4 tests (event lifecycle, seat floor, archival vs delete)
- `unit/bookings.unit.test.ts` — 6 tests (pricing, eligibility, cancellation bounds, SHA-256 hash, `fast-check` seat properties)
- `unit/bookings.service.test.ts` — 2 tests (transactional delegation, `canCancel` window computation)
- `unit/middleware.test.ts` — 6 tests (JWT auth `401`, RBAC `403`, CSRF `403`, validation `400`, `PrismaClientInitializationError` `503`)
- `unit/app.test.ts` — 3 tests (`/api/health`, `/api/ready`, OpenAPI `3.1.0`, Helmet, correlation IDs, `404`)
- `integration/auth.integration.test.ts` — 2 tests (Neon PostgreSQL registration, `HttpOnly` cookie, duplicate email, admin seed, RBAC)
- `integration/events.integration.test.ts` — 2 tests (Neon PostgreSQL CRUD, multi-filter search, atomic `add-seats`, booking-preserving archival)
- `integration/bookings.concurrency.integration.test.ts` — 3 tests (Neon PostgreSQL concurrent 5-seat race, concurrent `Idempotency-Key` replay/conflict, price snapshot immutability)
- `integration/cancellation.integration.test.ts` — 1 test (Neon PostgreSQL concurrent double-cancellation single restoration, ownership, start-time cutoff)
- `integration/admin.insights.integration.test.ts` — 2 tests (Neon PostgreSQL `GET /api/admin/users`, `GET /api/events/:id/bookings`, RBAC & zero `passwordHash` leakage)

### Frontend (`frontend/tests/` & `frontend/e2e/`)
- `tests/app.test.tsx` — 6 tests (Discovery + `axe-core` a11y, exact minor-unit checkout + `Idempotency-Key`, sold-out guard, login validation + demo organizer quick-fill, My Bookings cancellation modal, offline 503 preview fallback)
- `tests/admin.test.tsx` — 5 tests (Admin role guard, Box Office Dashboard seats/add-seats, Attendee Bookings modal & Users directory tab, Organizer quick-access section on home page, Event Details view)
- `e2e/booking-flow.spec.ts` — 4 tests (Desktop Chrome & Mobile Pixel 7: visitor register → discover → book → My Bookings → cancel; organizer sign-in → Dashboard → Events & Users tab)

## 4. Static & Build Checks (Verified Passing)
- Backend & Frontend: `npm run format:check`, `npm run lint` (0 errors, 0 warnings), `npm run typecheck`, and `npm run build` all pass cleanly.

## 5. Known Test Limitations
- Frontend `axe-core` runs under `jsdom`, which does not implement `HTMLCanvasElement.prototype.getContext` for computed pixel color-contrast checks; palette contrast is verified via design tokens and Playwright browser rendering.
