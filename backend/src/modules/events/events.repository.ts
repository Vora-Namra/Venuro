import { Prisma, type EventCategory, type EventStatus, type PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../shared/errors';
import { Money } from '../../shared/money';
import type { CreateEventInput, EventSearchQuery, UpdateEventInput } from './events.schema';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDate: Date;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedEvents {
  items: EventRecord[];
  total: number;
}

export interface EventsRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByCode(eventCode: string): Promise<EventRecord | null>;
  create(data: CreateEventInput): Promise<EventRecord>;
  update(
    id: string,
    data: Partial<UpdateEventInput> & { availableSeats?: number },
  ): Promise<EventRecord>;
  addSeatsAtomic(id: string, seats: number): Promise<EventRecord | null>;
  countBookingsForEvent(id: string): Promise<number>;
  countConfirmedTicketsForEvent(id: string): Promise<number>;
  archiveEvent(id: string): Promise<EventRecord>;
  deleteEvent(id: string): Promise<void>;
  listUpcoming(
    now: Date,
    page: number,
    limit: number,
    sortBy: 'eventDate' | 'ticketPrice' | 'name' | 'createdAt',
    sortOrder: 'asc' | 'desc',
  ): Promise<PaginatedEvents>;
  searchUpcoming(now: Date, query: EventSearchQuery): Promise<PaginatedEvents>;
  listAdminAll(page: number, limit: number): Promise<PaginatedEvents>;
}

function mapEvent(row: {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDate: Date;
  ticketPrice: Prisma.Decimal;
  totalSeats: number;
  availableSeats: number;
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
}): EventRecord {
  return {
    id: row.id,
    eventCode: row.eventCode,
    name: row.name,
    description: row.description,
    venue: row.venue,
    category: row.category,
    eventDate: row.eventDate,
    ticketPrice: Money.fromDecimal(row.ticketPrice.toString()).toDecimalString(),
    totalSeats: row.totalSeats,
    availableSeats: row.availableSeats,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PrismaEventsRepository implements EventsRepository {
  private readonly eventsTable: Prisma.Sql;

  constructor(
    private readonly prisma: PrismaClient,
    schema = 'public',
  ) {
    this.eventsTable = Prisma.raw(`"${schema}"."events"`);
  }

  async findById(id: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row ? mapEvent(row) : null;
  }

  async findByCode(eventCode: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { eventCode } });
    return row ? mapEvent(row) : null;
  }

  async create(data: CreateEventInput): Promise<EventRecord> {
    const row = await this.prisma.event.create({
      data: {
        eventCode: data.eventCode,
        name: data.name,
        description: data.description,
        venue: data.venue,
        category: data.category,
        eventDate: data.eventDate,
        ticketPrice: new Prisma.Decimal(data.ticketPrice),
        totalSeats: data.totalSeats,
        availableSeats: data.totalSeats,
        status: 'ACTIVE',
      },
    });
    return mapEvent(row);
  }

  async update(
    id: string,
    data: Partial<UpdateEventInput> & { availableSeats?: number },
  ): Promise<EventRecord> {
    const row = await this.prisma.event.update({
      where: { id },
      data: {
        ...(data.eventCode !== undefined ? { eventCode: data.eventCode } : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.venue !== undefined ? { venue: data.venue } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.eventDate !== undefined ? { eventDate: data.eventDate } : {}),
        ...(data.ticketPrice !== undefined
          ? { ticketPrice: new Prisma.Decimal(data.ticketPrice) }
          : {}),
        ...(data.totalSeats !== undefined ? { totalSeats: data.totalSeats } : {}),
        ...(data.availableSeats !== undefined ? { availableSeats: data.availableSeats } : {}),
      },
    });
    return mapEvent(row);
  }

  async addSeatsAtomic(id: string, seats: number): Promise<EventRecord | null> {
    return this.prisma.$transaction(
      async (tx) => {
        const locked = await tx.$queryRaw<Array<{ id: string; status: EventStatus }>>`
        SELECT id, status FROM ${this.eventsTable} WHERE id = ${id}::uuid FOR UPDATE
      `;
        const row = locked[0];
        if (!row) {
          return null;
        }
        if (row.status !== 'ACTIVE') {
          throw new ConflictError('EVENT_ARCHIVED', 'Cannot add seats to an archived event.');
        }

        const updated = await tx.event.update({
          where: { id },
          data: {
            totalSeats: { increment: seats },
            availableSeats: { increment: seats },
          },
        });
        return mapEvent(updated);
      },
      { maxWait: 15_000, timeout: 20_000 },
    );
  }

  async countBookingsForEvent(id: string): Promise<number> {
    return this.prisma.booking.count({ where: { eventId: id } });
  }

  async countConfirmedTicketsForEvent(id: string): Promise<number> {
    const agg = await this.prisma.booking.aggregate({
      where: { eventId: id, status: 'CONFIRMED' },
      _sum: { ticketCount: true },
    });
    return agg._sum.ticketCount ?? 0;
  }

  async archiveEvent(id: string): Promise<EventRecord> {
    const row = await this.prisma.event.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
    return mapEvent(row);
  }

  async deleteEvent(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async listUpcoming(
    now: Date,
    page: number,
    limit: number,
    sortBy: 'eventDate' | 'ticketPrice' | 'name' | 'createdAt',
    sortOrder: 'asc' | 'desc',
  ): Promise<PaginatedEvents> {
    const where: Prisma.EventWhereInput = {
      status: 'ACTIVE',
      eventDate: { gt: now },
    };

    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items: rows.map(mapEvent), total };
  }

  async searchUpcoming(now: Date, query: EventSearchQuery): Promise<PaginatedEvents> {
    const dateFilter: Prisma.DateTimeFilter = { gt: now };
    if (query.startDate && query.startDate.getTime() > now.getTime()) {
      dateFilter.gte = query.startDate;
    }
    if (query.endDate) {
      dateFilter.lte = query.endDate;
    }

    const andConditions: Prisma.EventWhereInput[] = [
      { status: 'ACTIVE' },
      { eventDate: dateFilter },
    ];

    if (query.q) {
      andConditions.push({
        OR: [
          { name: { contains: query.q, mode: 'insensitive' } },
          { venue: { contains: query.q, mode: 'insensitive' } },
          { eventCode: { contains: query.q, mode: 'insensitive' } },
        ],
      });
    }
    if (query.name) {
      andConditions.push({ name: { contains: query.name, mode: 'insensitive' } });
    }
    if (query.venue) {
      andConditions.push({ venue: { contains: query.venue, mode: 'insensitive' } });
    }
    if (query.category) {
      andConditions.push({ category: query.category });
    }
    if (query.minPrice !== undefined) {
      andConditions.push({ ticketPrice: { gte: new Prisma.Decimal(query.minPrice) } });
    }
    if (query.maxPrice !== undefined) {
      andConditions.push({ ticketPrice: { lte: new Prisma.Decimal(query.maxPrice) } });
    }

    const where: Prisma.EventWhereInput = { AND: andConditions };

    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: [{ [query.sortBy]: query.sortOrder }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items: rows.map(mapEvent), total };
  }

  async listAdminAll(page: number, limit: number): Promise<PaginatedEvents> {
    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        orderBy: [{ eventDate: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.event.count(),
    ]);

    return { items: rows.map(mapEvent), total };
  }
}

export function assertEventExists(event: EventRecord | null): EventRecord {
  if (!event) {
    throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
  }
  return event;
}
