# Venuro Architecture Overview

## 1. Modular Monolith Backend (`backend/`)
- **HTTP Transport & Security (`src/app.ts`, `src/middleware/`)**: Helmet, explicit CORS allowlist, `correlationIdMiddleware`, Pino JSON HTTP logger with sensitive-key redaction, rate limiters (`auth` and `booking`), double-submit CSRF protection (`X-CSRF-Token`), and centralized `errorHandler`.
- **Feature Modules (`src/modules/`)**:
  - `auth/`: Registration (`USER` fixed), Argon2id password hashing, HS256 JWT `HttpOnly` cookies, `/me`, `/logout`, `/csrf`.
  - `events/`: Public discovery & search (`/api/events`, `/api/events/search`, `/api/events/:id`), admin CRUD, atomic `add-seats`, booking-preserving `ARCHIVED` soft-delete.
  - `bookings/`: Row-locked transactional ticket booking (`SELECT ... FOR UPDATE`), `Idempotency-Key` deduplication/conflict detection, exact `Money` snapshot pricing, `GET /api/bookings/me`, and atomic single-restoration cancellation.
  - `health/`: Liveness (`/api/health`) and PostgreSQL readiness (`/api/ready`).
- **Shared Core (`src/shared/`)**: `Money` (`bigint` minor units), `Clock` (`SystemClock` / `FixedClock`), typed `AppError` hierarchy, `parseUuidParam`, and structured logger.

## 2. Feature-Sliced Frontend (`frontend/`)
- **Editorial Design System (`src/design-system/`)**: Alabaster canvas (`#FAF8F5`), deep charcoal ink (`#141413`), vermilion accent (`#C84B31`), Instrument Serif + Plus Jakarta Sans + JetBrains Mono tabular typography, accessible modals and form inputs.
- **State & Networking (`src/lib/`, `src/features/`)**: TanStack Query cache management & invalidation, React Hook Form + Zod validation, automatic CSRF header injection, and per-attempt `Idempotency-Key` generation on checkout.
