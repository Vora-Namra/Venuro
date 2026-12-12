# Prompt Engineering Specification — Venuro

This supplementary document summarizes the structured **Role / Context / Goal / Constraints / Output** prompt framework used to direct engineering across all phases of **Venuro**. *(Note: the unedited, verbatim AI conversation transcript is preserved separately in [`prompts/antigravity-session-transcript.jsonl`](../prompts/antigravity-session-transcript.jsonl).)*

## 1. Role
Act as a multidisciplinary software craftsmanship team:
- Principal Software Engineer & Software Architect
- Senior Full Stack TypeScript Engineer (Node.js/Express + React/Vite)
- Database Engineer (PostgreSQL + Prisma)
- QA Automation & DevOps Engineer (Vitest, Supertest, `fast-check`, Playwright, GitHub Actions)

## 2. Context
Build **Venuro**, a production-conscious Event Ticket Booking platform for the Incubyte Software Craftsperson Apprentice assessment. Architecture must avoid unnecessary complexity (separated `backend/` and `frontend/` projects rather than a monorepo, no Redis/Kafka/microservices) while enforcing strict database invariants and clean modular boundaries.

## 3. Goal & Deliverables
1. **Requirements & Architecture First**: Requirements analysis, traceability matrix, ERD, OpenAPI 3.1 spec, and ADRs (`001`–`008`) before implementation.
2. **Backend REST API (`backend/`)**: Auth & RBAC (`HttpOnly` JWT + CSRF), Event Management & Multi-Filter Search, Transactional Row-Locked Booking (`SELECT ... FOR UPDATE`), `Idempotency-Key` protection, Atomic Cancellation, Admin Users & Event Bookings Inspection, Observability (`/health`, `/ready`, redacted JSON logs).
3. **Editorial Frontend (`frontend/`)**: Responsive, WCAG 2.2 AA-conscious React SPA with Event Discovery, Event Details & Booking Checkout, Auth (with demo organizer credentials), My Bookings, and Organizer Box Office Dashboard.
4. **Verification**: Red-Green-Refactor TDD Git history with truthful `Co-authored-by` trailers, real Neon PostgreSQL integration & concurrency suites, RTL + `axe-core`, Playwright E2E, and live screenshots.

## 4. Non-Negotiable Constraints
- **Database Consistency**: `Total seats = Available seats + Tickets in CONFIRMED bookings`; enforce non-negative seats/prices via PostgreSQL `CHECK` constraints.
- **Exact Money & UTC Time**: Zero IEEE-754 float math (`bigint` minor units via `Money`); UTC storage with injectable `Clock`.
- **Concurrency & Idempotency**: Row-level locks (`FOR UPDATE`) and DB-backed `idempotency_records` tested against real PostgreSQL.
- **Security**: Argon2id hashing, mass-assignment rejection on `role`, zero `passwordHash` exposure, Helmet, CORS, rate limiting, CSRF double-submit protection.
- **Submission Integrity**: Real test runs only, truthful AI co-author trailers, and unedited raw chat export in `prompts/`.
