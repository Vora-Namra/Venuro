# Testing Strategy

## 1. Pyramid & Tooling
- **Unit & Property Tests (`backend/tests/unit/`)**: Vitest + `fast-check`. Covers `Money` minor-unit arithmetic, `Clock` boundary checks, domain validation, logger redaction, and booking invariant properties.
- **PostgreSQL Integration & Concurrency Tests (`backend/tests/integration/`)**: Vitest (`fileParallelism: false`) + Supertest against a **real PostgreSQL database** (`TEST_DATABASE_URL`). Covers auth, RBAC, CSRF, search/pagination, transactional rollback, `SELECT ... FOR UPDATE` concurrent booking races, concurrent duplicate cancellations, and idempotency key races.
- **Frontend Component & Accessibility Tests (`frontend/tests/`)**: Vitest + React Testing Library + `@testing-library/user-event` + `axe-core`. Covers form validation, loading/empty/error states, booking/cancellation UI, and WCAG 2.2 AA accessibility assertions.
- **End-to-End Tests (`frontend/e2e/`)**: Playwright (Desktop Chrome & Mobile Pixel 7 viewports) against the running backend + frontend + PostgreSQL stack.

## 2. Strict Red-Green-Refactor Process
1. **RED**: Write failing unit/integration test describing the requirement or invariant, run Vitest, confirm failure for the expected reason.
2. **GREEN**: Write minimal clean code to satisfy the test, rerun Vitest, confirm pass.
3. **REFACTOR**: Extract helpers, eliminate duplication, verify strict TypeScript & lint, rerun full suite.
