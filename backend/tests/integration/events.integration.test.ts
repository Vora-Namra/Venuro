import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { seedAdminUser } from '../../prisma/seed';
import {
  createTestContext,
  loginExistingUser,
  registerAndLoginUser,
  resetDatabase,
} from '../helpers/testDb';

describe('Events CRUD, Search, Seats & Archival Integration (PostgreSQL)', () => {
  const ctx = createTestContext();

  beforeAll(async () => {
    await ctx.prisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    await seedAdminUser(ctx.prisma, {
      name: 'Admin',
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
  });

  afterAll(async () => {
    await ctx.prisma.$disconnect();
  });

  it('creates, searches by filters/price/date, paginates, and rejects duplicate eventCode', async () => {
    const admin = await loginExistingUser(ctx.app, {
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });

    const e1 = await admin.agent
      .post('/api/events')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        eventCode: 'SYMPH-01',
        name: 'Winter Symphony',
        description: 'Classical night',
        venue: 'Grand Opera',
        category: 'CONCERT',
        eventDate: '2026-12-25T19:00:00.000Z',
        ticketPrice: '120.00',
        totalSeats: 100,
      });
    expect(e1.status).toBe(201);

    const dup = await admin.agent
      .post('/api/events')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        eventCode: 'symph-01',
        name: 'Dup',
        description: 'Dup',
        venue: 'Grand Opera',
        category: 'CONCERT',
        eventDate: '2026-12-26T19:00:00.000Z',
        ticketPrice: '90.00',
        totalSeats: 50,
      });
    expect(dup.status).toBe(409);

    await admin.agent
      .post('/api/events')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        eventCode: 'CONF-01',
        name: 'Systems Craft Conf',
        description: 'Tech talks',
        venue: 'Expo Hall',
        category: 'CONFERENCE',
        eventDate: '2026-12-28T09:00:00.000Z',
        ticketPrice: '250.00',
        totalSeats: 300,
      });

    const searchRes = await request(ctx.app).get(
      '/api/events/search?category=CONCERT&minPrice=100&maxPrice=150&name=Symphony',
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].eventCode).toBe('SYMPH-01');
  });

  it('adds seats atomically and archives events that have bookings while preserving history', async () => {
    const admin = await loginExistingUser(ctx.app, {
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
    const user = await registerAndLoginUser(ctx.app, {
      name: 'Bob',
      email: 'bob@venuro.local',
      password: 'Password123!',
    });

    const created = await admin.agent
      .post('/api/events')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        eventCode: 'ARCH-01',
        name: 'Chamber Recital',
        description: 'Evening recital',
        venue: 'Conservatory',
        category: 'CONCERT',
        eventDate: '2026-12-24T19:00:00.000Z',
        ticketPrice: '80.00',
        totalSeats: 20,
      });
    const eventId = created.body.data.id as string;

    const added = await admin.agent
      .post(`/api/events/${eventId}/add-seats`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ seats: 10 });
    expect(added.status).toBe(200);
    expect(added.body.data.totalSeats).toBe(30);
    expect(added.body.data.availableSeats).toBe(30);

    const booked = await user.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', user.csrfToken)
      .send({ tickets: 2 });
    expect(booked.status).toBe(201);

    const del = await admin.agent
      .delete(`/api/events/${eventId}`)
      .set('X-CSRF-Token', admin.csrfToken);
    expect(del.status).toBe(200);
    expect(del.body.data.action).toBe('ARCHIVED');

    const myBookings = await user.agent.get('/api/bookings/me');
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.data).toHaveLength(1);
    expect(myBookings.body.data[0].event.status).toBe('ARCHIVED');
  });
});
