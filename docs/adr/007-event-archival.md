# ADR-007: Event Archival vs. Destructive Deletion

## 1. Context
Admins may delete events that already have historical confirmed or cancelled bookings.

## 2. Problem
Hard-deleting an event with bookings either fails due to foreign key constraints (`ON DELETE RESTRICT`) or destroys user booking history and financial snapshots.

## 3. Considered Alternatives
1. **Cascade delete bookings**: Destroys historical financial/user records.
2. **Conditional soft-archive (`ARCHIVED`) when bookings exist, hard-delete when zero bookings exist**: Preserves all historical bookings while keeping clean DB hygiene for unused drafts.

## 4. Decision
On `DELETE /api/events/:id`, if `bookings.count({ eventId }) > 0`, transition `events.status` to `ARCHIVED` (`{ action: 'ARCHIVED' }`); otherwise hard-delete (`{ action: 'DELETED' }`).

## 5. Reasoning
- `ARCHIVED` events are excluded from public discovery (`GET /api/events`, `/search`) and blocked from new bookings (`409 EVENT_ARCHIVED`), yet remain readable in `GET /api/bookings/me` and `GET /api/events/:id`.

## 6. Consequences
- Historical booking integrity is preserved without orphan records.

## 7. Testing Implications
- Integration tests verify `DELETE` on an event with bookings sets `status = ARCHIVED` and preserves `GET /api/bookings/me`.
