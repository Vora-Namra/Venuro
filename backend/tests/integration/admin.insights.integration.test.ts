import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { seedAdminUser } from '../../prisma/seed';
import {
  createTestContext,
  loginExistingUser,
  registerAndLoginUser,
  resetDatabase,
} from '../helpers/testDb';

describe('Admin Users & Event Bookings Inspection (PostgreSQL)', () => {
  const ctx = createTestContext();

  beforeAll(async () => {
    await ctx.prisma.$connect();
  });

  beforeEach(async () => {
    ctx.clock.setNow(new Date('2026-12-12T12:00:00.000Z'));
    await resetDatabase(ctx.prisma, ctx.schema);
    await seedAdminUser(ctx.prisma, {
      name: 'System Admin',
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
  });

  afterAll(async () => {
    await ctx.prisma.$disconnect();
  });

  it('lists every registered user with booking counts for ADMIN without exposing passwordHash and blocks USER', async () => {
    const admin = await loginExistingUser(ctx.app, {
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
    const alice = await registerAndLoginUser(ctx.app, {
      name: 'Alice Buyer',
      email: 'alice@venuro.local',
      password: 'Password123!',
    });
    await registerAndLoginUser(ctx.app, {
      name: 'Bob Idle',
      email: 'bob@venuro.local',
      password: 'Password123!',
    });

    const unauth = await request(ctx.app).get('/api/admin/users');
    expect(unauth.status).toBe(401);

    const forbidden = await alice.agent.get('/api/admin/users');
    expect(forbidden.status).toBe(403);

    const evtRes = await admin.agent.post('/api/events').set('X-CSRF-Token', admin.csrfToken).send({
      eventCode: 'ADM-USR-1',
      name: 'Gala Concert',
      description: 'Evening performance',
      venue: 'Grand Hall',
      category: 'CONCERT',
      eventDate: '2026-12-25T19:00:00.000Z',
      ticketPrice: '75.00',
      totalSeats: 50,
    });
    const eventId = evtRes.body.data.id as string;

    const bookRes = await alice.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);

    const usersRes = await admin.agent.get('/api/admin/users');
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.data).toHaveLength(3);

    const aliceRow = usersRes.body.data.find(
      (u: { email: string }) => u.email === 'alice@venuro.local',
    );
    expect(aliceRow).toBeDefined();
    expect(aliceRow.passwordHash).toBeUndefined();
    expect(aliceRow.confirmedBookingsCount).toBe(1);
    expect(aliceRow.totalTicketsBooked).toBe(3);
  });

  it('shows per-event seat breakdown and which users booked seats for ADMIN only', async () => {
    const admin = await loginExistingUser(ctx.app, {
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
    const alice = await registerAndLoginUser(ctx.app, {
      name: 'Alice Buyer',
      email: 'alice@venuro.local',
      password: 'Password123!',
    });
    const bob = await registerAndLoginUser(ctx.app, {
      name: 'Bob Buyer',
      email: 'bob@venuro.local',
      password: 'Password123!',
    });

    const evtRes = await admin.agent.post('/api/events').set('X-CSRF-Token', admin.csrfToken).send({
      eventCode: 'ADM-EVT-1',
      name: 'Chamber Night',
      description: 'String quartet',
      venue: 'Conservatory',
      category: 'CONCERT',
      eventDate: '2026-12-26T20:00:00.000Z',
      ticketPrice: '60.00',
      totalSeats: 20,
    });
    const eventId = evtRes.body.data.id as string;

    await alice.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ tickets: 4 });
    const bobBook = await bob.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', bob.csrfToken)
      .send({ tickets: 2 });
    await bob.agent
      .post(`/api/bookings/${bobBook.body.data.id}/cancel`)
      .set('X-CSRF-Token', bob.csrfToken);

    const forbidden = await alice.agent.get(`/api/events/${eventId}/bookings`);
    expect(forbidden.status).toBe(403);

    const res = await admin.agent.get(`/api/events/${eventId}/bookings`);
    expect(res.status).toBe(200);
    expect(res.body.data.event.totalSeats).toBe(20);
    expect(res.body.data.event.availableSeats).toBe(16);
    expect(res.body.data.event.bookedSeats).toBe(4);
    expect(res.body.data.bookings).toHaveLength(2);

    const aliceBooking = res.body.data.bookings.find(
      (b: { user: { email: string } }) => b.user.email === 'alice@venuro.local',
    );
    expect(aliceBooking.ticketCount).toBe(4);
    expect(aliceBooking.status).toBe('CONFIRMED');

    const bobBooking = res.body.data.bookings.find(
      (b: { user: { email: string } }) => b.user.email === 'bob@venuro.local',
    );
    expect(bobBooking.status).toBe('CANCELLED');
  });
});
