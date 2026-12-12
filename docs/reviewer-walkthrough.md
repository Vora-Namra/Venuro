# Reviewer Walkthrough

1. **Architecture & Decisions**: Start with [architecture.md](architecture.md), [database-diagram.md](database-diagram.md), and [docs/adr/](adr/) to see why Venuro uses a separated `backend/` + `frontend/` structure, `HttpOnly` JWT + CSRF, minor-unit `Money`, `SELECT ... FOR UPDATE` booking locks, DB-backed idempotency, and event archival.
2. **TDD Git History**: Run `git log --oneline` to trace the Red → Green → Refactor commit progression across `shared`, `auth`, `events`, `bookings`, and `frontend`.
3. **Database Invariants**: Inspect `backend/prisma/migrations/20261212000000_init/migration.sql` for PostgreSQL `CHECK` constraints (`available_seats >= 0`, `available_seats <= total_seats`, `ticket_count >= 1`, `ticket_price >= 0`) and composite search indexes.
4. **Concurrency & Idempotency**: Inspect `backend/src/modules/bookings/bookings.repository.ts` and `backend/tests/integration/bookings.concurrency.integration.test.ts` + `cancellation.integration.test.ts`.
5. **Frontend Craft**: Inspect `frontend/src/pages/DiscoveryPage.tsx`, `BookingPanel.tsx`, `MyBookingsPage.tsx`, `AdminEventsPage.tsx`, and accessibility tests in `frontend/tests/app.test.tsx`.
