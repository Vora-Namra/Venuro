import { describe, expect, it, vi } from 'vitest';
import { FixedClock } from '../../src/shared/clock';
import { BusinessRuleError, ConflictError, NotFoundError } from '../../src/shared/errors';
import { EventsService } from '../../src/modules/events/events.service';
import type { EventRecord, EventsRepository } from '../../src/modules/events/events.repository';

function createInMemoryEventsRepo(
  initial: EventRecord[] = [],
  bookingsByEvent: Record<string, number> = {},
): EventsRepository {
  const events = [...initial];
  return {
    findById: vi.fn(async (id: string) => events.find((e) => e.id === id) ?? null),
    findByCode: vi.fn(async (code: string) => events.find((e) => e.eventCode === code) ?? null),
    create: vi.fn(async (data) => {
      const rec: EventRecord = {
        id: `evt-${events.length + 1}`,
        eventCode: data.eventCode,
        name: data.name,
        description: data.description,
        venue: data.venue,
        category: data.category,
        eventDate: data.eventDate,
        ticketPrice: data.ticketPrice,
        totalSeats: data.totalSeats,
        availableSeats: data.totalSeats,
        status: 'ACTIVE',
        createdAt: new Date('2026-12-12T00:00:00.000Z'),
        updatedAt: new Date('2026-12-12T00:00:00.000Z'),
      };
      events.push(rec);
      return rec;
    }),
    update: vi.fn(async (id, data) => {
      const idx = events.findIndex((e) => e.id === id);
      const existing = events[idx];
      if (!existing) throw new Error('Not found');
      const updated = { ...existing, ...data, updatedAt: new Date('2026-12-12T01:00:00.000Z') };
      events[idx] = updated;
      return updated;
    }),
    addSeatsAtomic: vi.fn(async (id, seats) => {
      const idx = events.findIndex((e) => e.id === id);
      const existing = events[idx];
      if (!existing) return null;
      const updated = {
        ...existing,
        totalSeats: existing.totalSeats + seats,
        availableSeats: existing.availableSeats + seats,
      };
      events[idx] = updated;
      return updated;
    }),
    countBookingsForEvent: vi.fn(async (id: string) => bookingsByEvent[id] ?? 0),
    countConfirmedTicketsForEvent: vi.fn(async (id: string) => bookingsByEvent[id] ?? 0),
    archiveEvent: vi.fn(async (id: string) => {
      const idx = events.findIndex((e) => e.id === id);
      const existing = events[idx];
      if (!existing) throw new Error('Not found');
      events[idx] = { ...existing, status: 'ARCHIVED' };
      return events[idx]!;
    }),
    deleteEvent: vi.fn(async (id: string) => {
      const idx = events.findIndex((e) => e.id === id);
      if (idx >= 0) events.splice(idx, 1);
    }),
    listUpcoming: vi.fn(async () => ({
      items: events.filter((e) => e.status === 'ACTIVE'),
      total: events.length,
    })),
    searchUpcoming: vi.fn(async () => ({
      items: events.filter((e) => e.status === 'ACTIVE'),
      total: events.length,
    })),
    listAdminAll: vi.fn(async () => ({ items: events, total: events.length })),
  };
}

describe('EventsService', () => {
  const clock = new FixedClock(new Date('2026-12-12T12:00:00.000Z'));

  it('creates an upcoming event and initializes availableSeats equal to totalSeats', async () => {
    const repo = createInMemoryEventsRepo();
    const service = new EventsService(repo, clock);

    const created = await service.createEvent({
      eventCode: 'VEN-101',
      name: 'Jazz Night',
      description: 'Live quartet',
      venue: 'Blue Note',
      category: 'CONCERT',
      eventDate: new Date('2026-12-20T20:00:00.000Z'),
      ticketPrice: '75.00',
      totalSeats: 100,
    });

    expect(created.availableSeats).toBe(100);
    expect(created.totalSeats).toBe(100);
    expect(created.ticketPrice).toBe('75.00');
  });

  it('rejects creating an event in the past or with a duplicate eventCode', async () => {
    const repo = createInMemoryEventsRepo([
      {
        id: 'evt-1',
        eventCode: 'EXISTING',
        name: 'Existing',
        description: 'Desc',
        venue: 'Hall',
        category: 'CONFERENCE',
        eventDate: new Date('2026-12-25T10:00:00.000Z'),
        ticketPrice: '50.00',
        totalSeats: 20,
        availableSeats: 20,
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    const service = new EventsService(repo, clock);

    await expect(
      service.createEvent({
        eventCode: 'PAST-1',
        name: 'Past Event',
        description: 'Desc',
        venue: 'Hall',
        category: 'CONCERT',
        eventDate: new Date('2026-12-12T11:00:00.000Z'),
        ticketPrice: '50.00',
        totalSeats: 10,
      }),
    ).rejects.toBeInstanceOf(BusinessRuleError);

    await expect(
      service.createEvent({
        eventCode: 'EXISTING',
        name: 'Dup Event',
        description: 'Desc',
        venue: 'Hall',
        category: 'CONCERT',
        eventDate: new Date('2026-12-25T10:00:00.000Z'),
        ticketPrice: '50.00',
        totalSeats: 10,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('archives events that have historical bookings and deletes events with zero bookings', async () => {
    const baseEvent: EventRecord = {
      id: 'evt-booked',
      eventCode: 'BOOKED-1',
      name: 'Booked Event',
      description: 'Desc',
      venue: 'Hall',
      category: 'THEATRE',
      eventDate: new Date('2026-12-25T10:00:00.000Z'),
      ticketPrice: '40.00',
      totalSeats: 50,
      availableSeats: 45,
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const emptyEvent: EventRecord = {
      ...baseEvent,
      id: 'evt-empty',
      eventCode: 'EMPTY-1',
      availableSeats: 50,
    };

    const repo = createInMemoryEventsRepo([baseEvent, emptyEvent], {
      'evt-booked': 1,
      'evt-empty': 0,
    });
    const service = new EventsService(repo, clock);

    const res1 = await service.deleteOrArchiveEvent('evt-booked');
    expect(res1).toEqual({ id: 'evt-booked', action: 'ARCHIVED' });

    const res2 = await service.deleteOrArchiveEvent('evt-empty');
    expect(res2).toEqual({ id: 'evt-empty', action: 'DELETED' });

    await expect(service.deleteOrArchiveEvent('missing')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('prevents reducing totalSeats below confirmed tickets and adds seats atomically', async () => {
    const repo = createInMemoryEventsRepo(
      [
        {
          id: 'evt-1',
          eventCode: 'CONF-1',
          name: 'Tech Conf',
          description: 'Desc',
          venue: 'Center',
          category: 'CONFERENCE',
          eventDate: new Date('2026-12-25T10:00:00.000Z'),
          ticketPrice: '100.00',
          totalSeats: 50,
          availableSeats: 40,
          status: 'ACTIVE',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      { 'evt-1': 10 },
    );
    const service = new EventsService(repo, clock);

    await expect(service.updateEvent('evt-1', { totalSeats: 8 })).rejects.toBeInstanceOf(
      ConflictError,
    );

    const added = await service.addSeats('evt-1', { seats: 25 });
    expect(added.totalSeats).toBe(75);
    expect(added.availableSeats).toBe(65);
  });
});
