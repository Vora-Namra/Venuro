# ADR-005: Database-Backed Booking Idempotency

## 1. Context
Network timeouts or user double-clicks can replay `POST /api/events/:id/book` requests.

## 2. Problem
Retrying a booking request must not create duplicate bookings or deduct seats twice, even when two identical requests arrive concurrently.

## 3. Considered Alternatives
1. **In-memory map**: Lost on restart and fails across instances.
2. **PostgreSQL `idempotency_records` table with `UNIQUE(user_id, idempotency_key)`**: Durable, transactional, and race-safe.

## 4. Decision
Persist `(user_id, idempotency_key, request_hash, status, response_status, response_body)` inside the same PostgreSQL transaction as the booking, using `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` to serialize concurrent identical keys.

## 5. Reasoning
- If Request A and Request B arrive simultaneously with the same key, PostgreSQL's unique index lock blocks Request B until Request A commits or rolls back.
- If Request A fails and rolls back, Request B acquires ownership cleanly; if Request A succeeds, Request B immediately replays the saved response.
- Reusing the same key with a different `{ eventId, tickets }` SHA-256 `request_hash` returns `409 IDEMPOTENCY_CONFLICT`.

## 6. Consequences
- Expired idempotency records (>24h) can be pruned periodically without affecting bookings (`ON DELETE SET NULL`).

## 7. Testing Implications
- Sequential replay, payload mismatch conflict (`409`), and concurrent identical-key `Promise.all` tests against PostgreSQL.
