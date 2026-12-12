# ADR-003: Database Design, Money Representation, and Time Handling

## 1. Context
Financial calculations (ticket price × quantity) and seat availability invariants (`totalSeats = availableSeats + confirmedTickets`) cannot tolerate rounding errors, timezone ambiguity, or invalid negative states.

## 2. Problem
JavaScript `number` uses IEEE-754 binary floating-point (e.g., `19.99 * 3 = 59.97000000000001`). Time comparisons using local server timezones cause boundary bugs around event start times.

## 3. Considered Alternatives
1. **Store integer cents in DB (`BIGINT`)**: Exact math, but deviates from PostgreSQL `NUMERIC(12,2)` decimal representation requested in the specification.
2. **Store `NUMERIC(12,2)` in PostgreSQL + `Money` minor-unit (`bigint`) Value Object in TypeScript**: Uses PostgreSQL `DECIMAL(12,2)` at persistence while converting to integer minor units (`cents/paise`) in domain code for all arithmetic.

## 4. Decision
Use PostgreSQL **`NUMERIC(12, 2)`** (`Prisma.Decimal`) for `ticket_price`, `unit_price`, and `total_price`, paired with a strict **`Money` Value Object** (`bigint` minor units) for all domain arithmetic, and **UTC `TIMESTAMPTZ` + injected `Clock`** for all time checks.

## 5. Reasoning
- Enforces non-negative prices, positive ticket quantities, and `0 <= available_seats <= total_seats` directly at the PostgreSQL layer via `CHECK` constraints.
- Zero floating-point error in price multiplication or formatting.
- Injecting `Clock` enables deterministic unit and integration testing of event start boundaries without sleeping or mutating system time.

## 6. Consequences
- All monetary values cross API boundaries as formatted decimal strings (e.g., `"499.00"`) or validated numbers converted cleanly into `Money`.
- Custom SQL migration steps maintain PostgreSQL `CHECK` constraints alongside Prisma migrations.

## 7. Testing Implications
- Unit & `fast-check` property tests verify `Money` multiplication, parsing, formatting, and non-negativity across arbitrary prices/quantities.
- Integration tests verify PostgreSQL `CHECK` constraints reject negative seats or `available_seats > total_seats`.
