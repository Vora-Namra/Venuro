# ADR-004: Booking Concurrency Control (`SELECT ... FOR UPDATE`)

## 1. Context
Multiple users can simultaneously request the final remaining seats for a popular event.

## 2. Problem
Without row-level synchronization, concurrent read-then-write requests observe stale `available_seats`, causing overselling (`available_seats < 0` or violating `total_seats = available_seats + confirmed_tickets`).

## 3. Considered Alternatives
1. **Application-level mutex / Redis distributed lock**: Fails across multiple server instances and adds Redis dependency without need.
2. **Optimistic locking with version column**: Causes retry loops or spurious failures under hot-event contention.
3. **PostgreSQL `SELECT ... FOR UPDATE` inside `$transaction` + `CHECK` constraints**: Serializes concurrent bookings per event row natively in PostgreSQL.

## 4. Decision
Use PostgreSQL pessimistic row locking (`SELECT ... FOR UPDATE` on `events`) inside a Prisma `$transaction`, backed by database `CHECK (available_seats >= 0)` and `CHECK (available_seats <= total_seats)`.

## 5. Reasoning
- Guarantees strict linearizability per event without external infrastructure.
- Contentions on different events run completely in parallel.
- Database `CHECK` constraints act as a final safety net against any software regression.

## 6. Consequences
- Transactions must remain short and never perform external network calls inside the lock.

## 7. Testing Implications
- Real PostgreSQL concurrency tests (`Promise.all`) verify 5 remaining seats + two simultaneous 4-ticket requests yields strictly 1 `201` and 1 `409 INSUFFICIENT_SEATS`.
