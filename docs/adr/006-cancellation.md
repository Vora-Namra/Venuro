# ADR-006: Atomic Cancellation & Single Seat Restoration

## 1. Context
Users can cancel `CONFIRMED` bookings strictly before `eventDate`, restoring tickets to `available_seats`.

## 2. Problem
Concurrent cancellation clicks must never transition `CONFIRMED -> CANCELLED` twice or restore `ticket_count` multiple times.

## 3. Considered Alternatives
1. **Read booking then update**: Vulnerable to race condition double restoration.
2. **`SELECT ... FOR UPDATE` on `bookings` and `events` inside `$transaction`**: Serializes concurrent cancellations on the same booking.

## 4. Decision
Lock the `bookings` row and `events` row with `FOR UPDATE` inside a single PostgreSQL transaction, validate ownership (`403 NOT_BOOKING_OWNER`), status (`409 BOOKING_ALREADY_CANCELLED`), and UTC `eventDate > clock.now()` (`400 EVENT_ALREADY_STARTED`), then atomically mark `CANCELLED` and increment `available_seats`.

## 5. Reasoning
- Ensures exact seat conservation (`total_seats = available_seats + confirmed_tickets`).
- Preserves cancelled bookings in `bookings` for auditability and user history.

## 6. Consequences
- Cancellation requests after `eventDate` are rejected deterministically by backend UTC time.

## 7. Testing Implications
- Concurrent double-cancellation tests verify 1 `200`, 1 `409`, and exact single restoration of `available_seats`.
