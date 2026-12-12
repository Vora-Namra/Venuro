# Engineering Self-Review Checklist (Backend & Frontend)

## 1. Correctness & Business Rules
- [x] `Money` uses `bigint` minor units (`19.99 * 3 === "59.97"`) with zero IEEE-754 float math.
- [x] `Clock` abstraction injected across `EventsService` and `BookingsService` using UTC timestamps.
- [x] PostgreSQL `CHECK` constraints enforce non-negative seats/prices and `available_seats <= total_seats`.
- [x] Booking (`SELECT ... FOR UPDATE`), `add-seats`, and cancellation (`SELECT ... FOR UPDATE`) run inside atomic PostgreSQL transactions.
- [x] `Idempotency-Key` uses DB unique constraint + row lock to handle sequential & concurrent replays and payload mismatch conflicts (`409`).

## 2. Security
- [x] Argon2id password hashing; `passwordHash` stripped from all API responses.
- [x] `registerSchema.strict()` prevents `role: "ADMIN"` mass assignment.
- [x] `HttpOnly` JWT cookie + `X-CSRF-Token` double-submit protection + Helmet + CORS allowlist + rate limiters + Pino sensitive field redaction.

## 3. Accessibility & UX
- [x] Semantic headings, labelled inputs with `aria-invalid`/`aria-describedby`, accessible modal escape/backdrop handling, and `axe-core` verified with 0 violations on Discovery view.
- [x] Loading skeletons, empty states, error alerts, sold-out/started disabled booking controls, and mobile drawer navigation implemented.

## 4. Pending Live Environment Verification
- [ ] Apply `prisma migrate deploy` and run `npm run test:integration` against PostgreSQL once DB connectivity is available locally or in CI.
- [ ] Run Playwright E2E and capture live `screenshots/`.
