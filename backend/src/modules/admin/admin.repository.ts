import type { BookingStatus, EventCategory, EventStatus, PrismaClient, Role } from '@prisma/client';
import { NotFoundError } from '../../shared/errors';
import { Money } from '../../shared/money';

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  confirmedBookingsCount: number;
  totalTicketsBooked: number;
}

export interface AdminEventBookingAttendee {
  id: string;
  bookingReference: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AdminEventBookingsReport {
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    eventDate: Date;
    status: EventStatus;
    totalSeats: number;
    availableSeats: number;
    bookedSeats: number;
  };
  bookings: AdminEventBookingAttendee[];
}

export interface AdminRepository {
  listUsers(page: number, limit: number): Promise<{ items: AdminUserSummary[]; total: number }>;
  getEventBookings(eventId: string): Promise<AdminEventBookingsReport>;
}

export class PrismaAdminRepository implements AdminRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listUsers(
    page: number,
    limit: number,
  ): Promise<{ items: AdminUserSummary[]; total: number }> {
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      }),
      this.prisma.user.count(),
    ]);

    const userIds = users.map((u) => u.id);
    const stats =
      userIds.length > 0
        ? await this.prisma.booking.groupBy({
            by: ['userId'],
            where: {
              userId: { in: userIds },
              status: 'CONFIRMED',
            },
            _count: { _all: true },
            _sum: { ticketCount: true },
          })
        : [];

    const statsMap = new Map(
      stats.map((s) => [
        s.userId,
        {
          count: s._count._all,
          tickets: s._sum.ticketCount ?? 0,
        },
      ]),
    );

    const items: AdminUserSummary[] = users.map((u) => {
      const agg = statsMap.get(u.id);
      return {
        ...u,
        confirmedBookingsCount: agg?.count ?? 0,
        totalTicketsBooked: agg?.tickets ?? 0,
      };
    });

    return { items, total };
  }

  async getEventBookings(eventId: string): Promise<AdminEventBookingsReport> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        eventCode: true,
        name: true,
        venue: true,
        category: true,
        eventDate: true,
        status: true,
        totalSeats: true,
        availableSeats: true,
      },
    });

    if (!event) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
    }

    const bookings = await this.prisma.booking.findMany({
      where: { eventId },
      orderBy: [{ bookedAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        bookingReference: true,
        ticketCount: true,
        unitPrice: true,
        totalPrice: true,
        status: true,
        bookedAt: true,
        cancelledAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const bookedSeats = event.totalSeats - event.availableSeats;

    return {
      event: {
        ...event,
        bookedSeats,
      },
      bookings: bookings.map((b) => ({
        ...b,
        unitPrice: Money.fromDecimal(b.unitPrice.toString()).toDecimalString(),
        totalPrice: Money.fromDecimal(b.totalPrice.toString()).toDecimalString(),
      })),
    };
  }
}
