import type { Clock } from '../../shared/clock';
import type { PaginationMeta } from '../../shared/http';
import type {
  BookTicketsRepoResult,
  BookingWithEventRecord,
  BookingsRepository,
} from './bookings.repository';

export interface UserBookingDto extends BookingWithEventRecord {
  canCancel: boolean;
}

export class BookingsService {
  constructor(
    private readonly repo: BookingsRepository,
    private readonly clock: Clock,
  ) {}

  async bookTickets(params: {
    userId: string;
    eventId: string;
    tickets: number;
    idempotencyKey?: string;
  }): Promise<BookTicketsRepoResult> {
    return this.repo.bookTicketsAtomic({
      ...params,
      now: this.clock.now(),
    });
  }

  async cancelBooking(bookingId: string, actorUserId: string): Promise<BookingWithEventRecord> {
    return this.repo.cancelBookingAtomic(bookingId, actorUserId, this.clock.now());
  }

  async getMyBookings(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: UserBookingDto[]; meta: PaginationMeta }> {
    const nowMs = this.clock.now().getTime();
    const { items, total } = await this.repo.listUserBookings(userId, page, limit);

    const enriched: UserBookingDto[] = items.map((booking) => ({
      ...booking,
      canCancel: booking.status === 'CONFIRMED' && booking.event.eventDate.getTime() > nowMs,
    }));

    return {
      items: enriched,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }
}
