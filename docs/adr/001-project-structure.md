# ADR-001: Separated Backend & Frontend Project Structure (Non-Monorepo)

## 1. Context
The application consists of an Express + Prisma + PostgreSQL REST API and a React + Vite + Tailwind SPA.

## 2. Problem
We need a repository structure that keeps backend and frontend cleanly isolated, supports independent CI/CD deployment (Render/Railway for backend, Vercel for frontend), and remains straightforward to run without workspace tooling overhead.

## 3. Considered Alternatives
1. **pnpm workspace monorepo (`apps/*`, `packages/shared`)**: Enables direct TypeScript package imports across apps, but adds workspace linking, build-order coupling, and extra deployment build filters.
2. **Separated `backend/` and `frontend/` directories**: Two independent Node/TypeScript projects in one Git repository, each with its own `package.json`, `tsconfig.json`, linter, test runner, and build output.

## 4. Decision
Adopt a **separated two-project layout (`backend/` and `frontend/`)** without a workspace monorepo (aligning with explicit engineering direction).

## 5. Reasoning
- Eliminates workspace build-ordering complexity during CI and cloud deployment (`Root Directory = backend` on Render/Railway, `Root Directory = frontend` on Vercel).
- Keeps backend domain/persistence dependencies strictly isolated from browser bundles.
- API contracts are documented via OpenAPI 3.1 (`docs/openapi.json`) and mirrored cleanly in frontend Zod schemas/types.

## 6. Consequences
- Slightly more explicit contract verification between backend responses and frontend API client types.
- Much simpler local setup (`cd backend && npm install`, `cd frontend && npm install`) and cloud deployment.

## 7. Testing Implications
- Backend unit + PostgreSQL integration suites run independently in `backend/`.
- Frontend unit/RTL/axe-core tests and Playwright E2E tests run independently in `frontend/`.
- CI runs both suites in parallel jobs plus an E2E verification job.
