import { describe, expect, it, vi } from 'vitest';
import { FixedClock } from '../../src/shared/clock';
import { BookingsService } from '../../src/modules/bookings/bookings.service';
import type {
  BookingWithEventRecord,
  BookingsRepository,
} from '../../src/modules/bookings/bookings.repository';

describe('BookingsService', () => {
  const clock = new FixedClock(new Date('2026-12-12T12:00:00.000Z'));

  const sampleBooking: BookingWithEventRecord = {
    id: 'bk-1',
    bookingReference: 'VEN-20261212-ABC123',
    userId: 'user-1',
    eventId: 'evt-1',
    ticketCount: 2,
    unitPrice: '50.00',
    totalPrice: '100.00',
    status: 'CONFIRMED',
    bookedAt: new Date('2026-12-12T12:00:00.000Z'),
    cancelledAt: null,
    event: {
      id: 'evt-1',
      eventCode: 'CON-1',
      name: 'Indie Fest',
      venue: 'Park Arena',
      category: 'FESTIVAL',
      eventDate: new Date('2026-12-20T18:00:00.000Z'),
      status: 'ACTIVE',
    },
  };

  it('creates a booking via transactional repository and passes clock time', async () => {
    const repo: BookingsRepository = {
      bookTicketsAtomic: vi.fn(async () => ({
        booking: sampleBooking,
        replayed: false,
        statusCode: 201,
      })),
      cancelBookingAtomic: vi.fn(async () => ({ ...sampleBooking, status: 'CANCELLED' as const })),
      listUserBookings: vi.fn(async () => ({ items: [sampleBooking], total: 1 })),
    };

    const service = new BookingsService(repo, clock);
    const result = await service.bookTickets({
      userId: 'user-1',
      eventId: 'evt-1',
      tickets: 2,
      idempotencyKey: 'key-123',
    });

    expect(result.statusCode).toBe(201);
    expect(result.replayed).toBe(false);
    expect(result.booking.totalPrice).toBe('100.00');
    expect(repo.bookTicketsAtomic).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        idempotencyKey: 'key-123',
        now: new Date('2026-12-12T12:00:00.000Z'),
      }),
    );
  });

  it('computes canCancel accurately on getMyBookings based on status and eventDate', async () => {
    const pastConfirmed: BookingWithEventRecord = {
      ...sampleBooking,
      id: 'bk-past',
      event: { ...sampleBooking.event, eventDate: new Date('2026-12-12T10:00:00.000Z') },
    };
    const cancelledFuture: BookingWithEventRecord = {
      ...sampleBooking,
      id: 'bk-cancelled',
      status: 'CANCELLED',
    };

    const repo: BookingsRepository = {
      bookTicketsAtomic: vi.fn(),
      cancelBookingAtomic: vi.fn(),
      listUserBookings: vi.fn(async () => ({
        items: [sampleBooking, pastConfirmed, cancelledFuture],
        total: 3,
      })),
    };

    const service = new BookingsService(repo, clock);
    const result = await service.getMyBookings('user-1', 1, 10);

    expect(result.items[0]?.canCancel).toBe(true);
    expect(result.items[1]?.canCancel).toBe(false);
    expect(result.items[2]?.canCancel).toBe(false);
    expect(result.meta.total).toBe(3);
  });
});
