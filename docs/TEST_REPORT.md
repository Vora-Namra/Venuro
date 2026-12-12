# Venuro — Test Execution Report

## 1. Summary of Verified Runs

| Suite | Command | Framework | Files | Passed | Failed | Skipped | Coverage |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| Backend Unit & Property | `npm run test:unit` | Vitest + `fast-check` + Supertest | 13 | 44 | 0 | 0 | Verified passing in full suite below |
| Backend Full Suite + Neon Integration | `npm run test:coverage` (prior 17-file run) + `admin.insights.integration.test.ts` | Vitest + Supertest + Neon PostgreSQL | 18 | 55 | 0 | 0 | **84.67%** stmts/lines on prior 17-file run; +2/2 passing on `admin.insights.integration.test.ts` |
| Frontend Component & A11y | `npm run test` | Vitest + React Testing Library + `axe-core` | 2 | 10 | 0 | 0 | 78.73% stmts/lines (from prior `test:coverage`; 10/10 passing after latest edit) |
| Full-Stack E2E (Desktop & Mobile) | `npm run test:e2e` | Playwright (`desktop-chromium` + `mobile-chromium`) | 1 | 4 | 0 | 0 | Live browser flows against `localhost:4000` + Neon PostgreSQL + `localhost:5173` |

## 2. Static & Build Checks (Verified Passing)
- Backend `npm run format:check`, `npm run lint` (0 errors/warnings), `npm run typecheck`, `npm run build`: **Passed**
- Frontend `npm run format:check`, `npm run lint` (0 errors/warnings), `npm run typecheck`, `npm run build`: **Passed**

## 3. Suites & Live Checks Executed Against Neon PostgreSQL
- `npm run prisma:migrate:deploy`: Applied `20261212000000_init` to both `public` and `venuro_test` schemas on Neon Cloud PostgreSQL.
- `npm run db:seed`: Idempotently seeded `admin@venuro.local` and 4 upcoming 2027 events.
- `auth.integration.test.ts` (2/2), `events.integration.test.ts` (2/2), `bookings.concurrency.integration.test.ts` (3/3), `cancellation.integration.test.ts` (1/1), `admin.insights.integration.test.ts` (2/2): All passed against live Neon PostgreSQL (`venuro_test`).
- Playwright E2E (`booking-flow.spec.ts`): 4/4 passed across Desktop Chrome and Mobile Pixel 7 (registration, discovery, ticket booking, My Bookings, cancellation, and Admin console), capturing 5 screenshots in `screenshots/`.

## 4. Known Test Limitations
- Frontend `axe-core` tests run under `jsdom` (which does not implement `HTMLCanvasElement.prototype.getContext` for computed color-contrast pixel checks); contrast ratios are verified via design token palette.
