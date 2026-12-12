import {
  Prisma,
  type BookingStatus,
  type EventCategory,
  type EventStatus,
  type IdempotencyStatus,
  type PrismaClient,
} from '@prisma/client';
import { ConflictError, NotFoundError } from '../../shared/errors';
import { Money } from '../../shared/money';
import {
  buildBookingRequestHash,
  calculateBookingPricing,
  generateBookingReference,
  validateBookingEligibility,
  validateCancellationEligibility,
} from './bookings.domain';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: Date;
  status: EventStatus;
}

export interface BookingWithEventRecord {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: BookingEventSummary;
}

export interface BookTicketsParams {
  userId: string;
  eventId: string;
  tickets: number;
  idempotencyKey?: string;
  now: Date;
}

export interface BookTicketsRepoResult {
  booking: BookingWithEventRecord;
  replayed: boolean;
  statusCode: number;
}

export interface BookingsRepository {
  bookTicketsAtomic(params: BookTicketsParams): Promise<BookTicketsRepoResult>;
  cancelBookingAtomic(
    bookingId: string,
    actorUserId: string,
    now: Date,
  ): Promise<BookingWithEventRecord>;
  listUserBookings(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: BookingWithEventRecord[]; total: number }>;
}

function mapBookingWithEvent(row: {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  unitPrice: Prisma.Decimal;
  totalPrice: Prisma.Decimal;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    eventDate: Date;
    status: EventStatus;
  };
}): BookingWithEventRecord {
  return {
    id: row.id,
    bookingReference: row.bookingReference,
    userId: row.userId,
    eventId: row.eventId,
    ticketCount: row.ticketCount,
    unitPrice: Money.fromDecimal(row.unitPrice.toString()).toDecimalString(),
    totalPrice: Money.fromDecimal(row.totalPrice.toString()).toDecimalString(),
    status: row.status,
    bookedAt: row.bookedAt,
    cancelledAt: row.cancelledAt,
    event: row.event,
  };
}

interface SerializedBookingPayload {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    eventDate: string;
    status: EventStatus;
  };
}

function serializeBookingForIdempotency(b: BookingWithEventRecord): SerializedBookingPayload {
  return {
    ...b,
    bookedAt: b.bookedAt.toISOString(),
    cancelledAt: b.cancelledAt ? b.cancelledAt.toISOString() : null,
    event: {
      ...b.event,
      eventDate: b.event.eventDate.toISOString(),
    },
  };
}

function hydrateBookingFromIdempotency(payload: SerializedBookingPayload): BookingWithEventRecord {
  return {
    ...payload,
    bookedAt: new Date(payload.bookedAt),
    cancelledAt: payload.cancelledAt ? new Date(payload.cancelledAt) : null,
    event: {
      ...payload.event,
      eventDate: new Date(payload.event.eventDate),
    },
  };
}

export class PrismaBookingsRepository implements BookingsRepository {
  private readonly eventsTable: Prisma.Sql;
  private readonly bookingsTable: Prisma.Sql;
  private readonly idempotencyTable: Prisma.Sql;

  constructor(
    private readonly prisma: PrismaClient,
    schema = 'public',
  ) {
    this.eventsTable = Prisma.raw(`"${schema}"."events"`);
    this.bookingsTable = Prisma.raw(`"${schema}"."bookings"`);
    this.idempotencyTable = Prisma.raw(`"${schema}"."idempotency_records"`);
  }

  async bookTicketsAtomic(params: BookTicketsParams): Promise<BookTicketsRepoResult> {
    return this.prisma.$transaction(
      async (tx) => {
        let idempotencyRecordId: string | null = null;
        const requestHash = buildBookingRequestHash(params.eventId, params.tickets);

        if (params.idempotencyKey) {
          const expiresAt = new Date(params.now.getTime() + 24 * 60 * 60 * 1000);
          const rows = await tx.$queryRaw<
            Array<{
              id: string;
              request_hash: string;
              status: IdempotencyStatus;
              response_status: number | null;
              response_body: Prisma.JsonValue | null;
            }>
          >`
          INSERT INTO ${this.idempotencyTable} (id, user_id, idempotency_key, request_hash, status, expires_at)
          VALUES (gen_random_uuid(), ${params.userId}::uuid, ${params.idempotencyKey}, ${requestHash}, 'IN_PROGRESS', ${expiresAt})
          ON CONFLICT (user_id, idempotency_key)
          DO UPDATE SET idempotency_key = ${this.idempotencyTable}.idempotency_key
          RETURNING id, request_hash, status, response_status, response_body
        `;

          const record = rows[0];
          if (!record) {
            throw new Error('Failed to acquire idempotency record lock');
          }

          if (record.request_hash !== requestHash) {
            throw new ConflictError(
              'IDEMPOTENCY_CONFLICT',
              'Idempotency-Key was already used with a different booking payload.',
            );
          }

          if (record.status === 'COMPLETED' && record.response_body) {
            return {
              booking: hydrateBookingFromIdempotency(
                record.response_body as unknown as SerializedBookingPayload,
              ),
              replayed: true,
              statusCode: record.response_status ?? 200,
            };
          }

          idempotencyRecordId = record.id;
        }

        const lockedEvents = await tx.$queryRaw<
          Array<{
            id: string;
            status: EventStatus;
            event_date: Date;
            ticket_price: Prisma.Decimal;
            available_seats: number;
          }>
        >`
        SELECT id, status, event_date, ticket_price, available_seats
        FROM ${this.eventsTable}
        WHERE id = ${params.eventId}::uuid
        FOR UPDATE
      `;

        const event = lockedEvents[0];
        if (!event) {
          throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
        }

        validateBookingEligibility(
          {
            status: event.status,
            eventDate: event.event_date,
            availableSeats: event.available_seats,
          },
          params.tickets,
          params.now,
        );

        await tx.$executeRaw`
        UPDATE ${this.eventsTable}
        SET available_seats = available_seats - ${params.tickets},
            updated_at = now()
        WHERE id = ${params.eventId}::uuid
      `;

        const pricing = calculateBookingPricing(
          Money.fromDecimal(event.ticket_price.toString()).toDecimalString(),
          params.tickets,
        );

        const bookingReference = generateBookingReference(params.now);

        const created = await tx.booking.create({
          data: {
            bookingReference,
            userId: params.userId,
            eventId: params.eventId,
            ticketCount: params.tickets,
            unitPrice: new Prisma.Decimal(pricing.unitPrice),
            totalPrice: new Prisma.Decimal(pricing.totalPrice),
            status: 'CONFIRMED',
            bookedAt: params.now,
          },
          include: {
            event: {
              select: {
                id: true,
                eventCode: true,
                name: true,
                venue: true,
                category: true,
                eventDate: true,
                status: true,
              },
            },
          },
        });

        const mapped = mapBookingWithEvent(created);

        if (idempotencyRecordId) {
          await tx.idempotencyRecord.update({
            where: { id: idempotencyRecordId },
            data: {
              status: 'COMPLETED',
              responseStatus: 201,
              responseBody: serializeBookingForIdempotency(
                mapped,
              ) as unknown as Prisma.InputJsonValue,
              bookingId: mapped.id,
            },
          });
        }

        return {
          booking: mapped,
          replayed: false,
          statusCode: 201,
        };
      },
      { maxWait: 15_000, timeout: 20_000 },
    );
  }

  async cancelBookingAtomic(
    bookingId: string,
    actorUserId: string,
    now: Date,
  ): Promise<BookingWithEventRecord> {
    return this.prisma.$transaction(
      async (tx) => {
        const lockedBookings = await tx.$queryRaw<
          Array<{
            id: string;
            user_id: string;
            event_id: string;
            ticket_count: number;
            status: BookingStatus;
          }>
        >`
        SELECT id, user_id, event_id, ticket_count, status
        FROM ${this.bookingsTable}
        WHERE id = ${bookingId}::uuid
        FOR UPDATE
      `;

        const bookingRow = lockedBookings[0];
        if (!bookingRow) {
          throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found.');
        }

        const lockedEvents = await tx.$queryRaw<Array<{ id: string; event_date: Date }>>`
        SELECT id, event_date
        FROM ${this.eventsTable}
        WHERE id = ${bookingRow.event_id}::uuid
        FOR UPDATE
      `;

        const eventRow = lockedEvents[0];
        if (!eventRow) {
          throw new NotFoundError('EVENT_NOT_FOUND', 'Associated event not found.');
        }

        validateCancellationEligibility(
          {
            userId: bookingRow.user_id,
            status: bookingRow.status,
            eventDate: eventRow.event_date,
          },
          actorUserId,
          now,
        );

        await tx.$executeRaw`
        UPDATE ${this.eventsTable}
        SET available_seats = available_seats + ${bookingRow.ticket_count},
            updated_at = now()
        WHERE id = ${bookingRow.event_id}::uuid
      `;

        const updatedBooking = await tx.booking.update({
          where: { id: bookingId },
          data: {
            status: 'CANCELLED',
            cancelledAt: now,
          },
          include: {
            event: {
              select: {
                id: true,
                eventCode: true,
                name: true,
                venue: true,
                category: true,
                eventDate: true,
                status: true,
              },
            },
          },
        });

        return mapBookingWithEvent(updatedBooking);
      },
      { maxWait: 15_000, timeout: 20_000 },
    );
  }

  async listUserBookings(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: BookingWithEventRecord[]; total: number }> {
    const where: Prisma.BookingWhereInput = { userId };

    const [rows, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        orderBy: [{ bookedAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          event: {
            select: {
              id: true,
              eventCode: true,
              name: true,
              venue: true,
              category: true,
              eventDate: true,
              status: true,
            },
          },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      items: rows.map(mapBookingWithEvent),
      total,
    };
  }
}
