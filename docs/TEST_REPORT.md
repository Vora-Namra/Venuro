# Venuro — Test Execution Report

## 1. Summary of Verified Local Runs

| Suite | Command | Framework | Files | Passed | Failed | Skipped | Coverage |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| Backend Unit & Property | `npx vitest run --config vitest.config.ts --coverage` | Vitest + `fast-check` + Supertest | 13 | 44 | 0 | 0 | 56.60% overall stmts (unit-only; 100% `bookings.domain.ts`, 97.27% `events.schema.ts`, 100% `auth.schema.ts`, 94.59% `bookings.service.ts`, 90.90% `auth.service.ts`, 98.97% `app.ts`) |
| Frontend Component & A11y | `npm run test` / `npm run test:coverage` | Vitest + React Testing Library + `axe-core` | 2 | 9 | 0 | 0 | 78.73% stmts/lines (from prior `test:coverage` run; 9/9 passing after latest edit) |

## 2. Static & Build Checks (Verified Passing)
- Backend `npm run format:check` (`prettier --check`): **Passed**
- Backend `npm run lint` (`eslint .`): **Passed (0 errors, 0 warnings)**
- Backend `npm run typecheck` (`tsc --noEmit`): **Passed**
- Backend `npm run build` (`tsc -p tsconfig.build.json`): **Passed**
- Frontend `npm run format:check` (`prettier --check`): **Passed**
- Frontend `npm run lint` (`eslint .`): **Passed (0 errors, 0 warnings)**
- Frontend `npm run typecheck` (`tsc -b --noEmit`): **Passed**
- Frontend `npm run build` (`tsc -b && vite build`): **Passed**

## 3. Suites Pending Live PostgreSQL / Running App
- **Backend PostgreSQL Integration & Concurrency (`npm run test:integration`)**: 4 test suites authored (`auth.integration.test.ts`, `events.integration.test.ts`, `bookings.concurrency.integration.test.ts`, `cancellation.integration.test.ts`) targeting a real PostgreSQL instance. Not executed in this local session because the current WiFi DNS resolver (`10.87.198.42`) refused `*.neon.tech` for Prisma's engine (`P1001`) and local PostgreSQL credentials were not configured. Runs automatically in GitHub Actions CI (`postgres:16-alpine` service container) and locally once `DATABASE_URL`/`TEST_DATABASE_URL` resolves.
- **Playwright E2E (`npm run test:e2e`)**: Authored in `frontend/e2e/booking-flow.spec.ts`; requires both backend (connected to PostgreSQL) and frontend servers running.

## 4. Known Test Limitations
- Frontend `axe-core` tests run under `jsdom` (which does not implement `HTMLCanvasElement.getContext` for computed color-contrast pixel checks); contrast ratios are verified via design token palette and Playwright Chromium checks.
- Repository SQL transaction paths (`bookings.repository.ts`, `events.repository.ts`, `auth.repository.ts`) are intentionally excluded from unit mocking and tested against real PostgreSQL in `tests/integration/`.
