# Database Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ IDEMPOTENCY_RECORDS : owns
    EVENTS ||--o{ BOOKINGS : receives
    BOOKINGS ||--o{ IDEMPOTENCY_RECORDS : referenced_by

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        enum role "USER | ADMIN"
        timestamptz created_at
        timestamptz updated_at
    }

    EVENTS {
        uuid id PK
        varchar event_code UK
        varchar name
        text description
        varchar venue
        enum category "CONCERT | CONFERENCE | SPORTS | THEATRE | WORKSHOP | FESTIVAL | OTHER"
        timestamptz event_date
        numeric ticket_price "NUMERIC(12,2) >= 0"
        int total_seats ">= 0"
        int available_seats "0 <= available_seats <= total_seats"
        enum status "ACTIVE | ARCHIVED"
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKINGS {
        uuid id PK
        varchar booking_reference UK
        uuid user_id FK
        uuid event_id FK
        int ticket_count ">= 1"
        numeric unit_price "NUMERIC(12,2) >= 0"
        numeric total_price "NUMERIC(12,2) >= 0"
        enum status "CONFIRMED | CANCELLED"
        timestamptz booked_at
        timestamptz cancelled_at
        timestamptz created_at
        timestamptz updated_at
    }

    IDEMPOTENCY_RECORDS {
        uuid id PK
        uuid user_id FK
        varchar idempotency_key
        varchar request_hash
        enum status "IN_PROGRESS | COMPLETED"
        int response_status
        jsonb response_body
        uuid booking_id FK
        timestamptz created_at
        timestamptz expires_at
    }
```

## Enforced Database Invariants
- `events`: `available_seats >= 0`, `total_seats >= 0`, `available_seats <= total_seats`, `ticket_price >= 0`, `UNIQUE(event_code)`.
- `bookings`: `ticket_count >= 1`, `unit_price >= 0`, `total_price >= 0`, `UNIQUE(booking_reference)`.
- `idempotency_records`: `UNIQUE(user_id, idempotency_key)`.
- Application transactional invariant: `total_seats = available_seats + SUM(ticket_count WHERE status = 'CONFIRMED')`.
