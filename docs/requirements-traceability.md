# Requirements Traceability Matrix

| Req ID | Requirement Summary | Planned Implementation | Planned Tests | Acceptance Criterion | Demo / Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| FR-AUTH-01 | User registration with duplicate email guard | `backend/src/modules/auth/*` | `auth.integration.test.ts` | Returns `201`, rejects duplicate email with `409` | Register UI / `POST /api/auth/register` |
| FR-AUTH-02 | Role fixed to `USER`; prevent mass assignment | `auth.schema.ts`, `auth.service.ts` | `auth.integration.test.ts` | Client-supplied `role: "ADMIN"` rejected/ignored | Integration test & Zod strict object |
| FR-AUTH-03/04 | Argon2id hashing, HttpOnly JWT cookie, CSRF protection | `auth.service.ts`, `middleware/auth.ts`, `middleware/csrf.ts` | `auth.integration.test.ts` | Expired/tampered JWT -> `401`, missing CSRF -> `403` | Login flow + cookie headers |
| FR-AUTH-05 | Idempotent admin seed from env | `backend/prisma/seed.ts` | `seed.integration.test.ts` | Re-running seed preserves single `ADMIN` | `npm run db:seed` |
| FR-EVT-01/05/06 | Admin event create & update, unique `eventCode` | `backend/src/modules/events/*` | `events.integration.test.ts` | Non-admin -> `403`; duplicate code -> `409` | Admin panel create/edit modal |
| FR-EVT-02/03/04 | Public discovery, multi-filter search, deterministic pagination | `events.repository.ts`, `events.service.ts` | `events.search.integration.test.ts` | Filters by name/venue/category/date/price | Discovery page filters & URL sync |
| FR-EVT-07 | Admin atomic `add-seats` | `events.service.ts` | `events.integration.test.ts` | `totalSeats` & `availableSeats` increase equally | Admin "Add Seats" action |
| FR-EVT-08 | Archive event with historical bookings on delete | `events.service.ts` | `events.integration.test.ts` | Event hidden from upcoming; bookings retained | Delete event -> check My Bookings |
| FR-BOOK-01/02/03 | Transactional booking, price snapshot, past/sold-out guards | `bookings.service.ts`, `bookings.repository.ts`, `shared/money.ts` | `bookings.unit.test.ts`, `bookings.property.test.ts`, `bookings.integration.test.ts` | Exact total price; atomic seat decrement | Event Details booking flow |
| NFR-CON-01 | Concurrent booking race protection | `SELECT ... FOR UPDATE` + DB `CHECK` constraints | `bookings.concurrency.integration.test.ts` | 5 seats left + two 4-ticket races -> 1 wins, 1 `409` | Concurrent integration run |
| FR-BOOK-04 | DB-backed `Idempotency-Key` support | `idempotency_records` + `bookings.repository.ts` | `bookings.idempotency.integration.test.ts` | Same key/payload replays; diff payload -> `409` | Replay booking request |
| FR-CANC-01/02/03 | View own bookings & atomic single cancellation before start | `bookings.service.ts`, `bookings.repository.ts` | `cancellation.integration.test.ts` | Owner only, before start, restores seats once | My Bookings cancel button |
| FR-FE-01 | Responsive Editorial SPA (Discovery, Details, Auth, Bookings, Admin) | `frontend/src/*` | RTL + `axe-core` + Playwright E2E | All flows work on desktop & mobile | Screenshots + E2E run |
| FR-OBS-01 | Structured JSON logs, correlation ID, `/health`, `/ready`, shutdown | `middleware/logger.ts`, `modules/health/*` | `health.integration.test.ts`, `logger.unit.test.ts` | Secrets redacted; `/ready` verifies DB | `GET /api/ready` |
| FR-ADM-02 | Admin users directory & per-event attendee bookings report | `backend/src/modules/admin/*`, `AdminEventsPage.tsx`, `EventBookingsModal.tsx` | `admin.insights.integration.test.ts`, `admin.test.tsx` | Admin-only (`403` for `USER`), no `passwordHash`, exact seat breakdown | Admin Console Users tab & Bookings modal |
