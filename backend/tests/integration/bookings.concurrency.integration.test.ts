import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedAdminUser } from '../../prisma/seed';
import {
  createTestContext,
  loginExistingUser,
  registerAndLoginUser,
  resetDatabase,
} from '../helpers/testDb';

describe('Booking Concurrency & Idempotency Integration (PostgreSQL)', () => {
  const ctx = createTestContext();

  beforeAll(async () => {
    await ctx.prisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma, ctx.schema);
    await seedAdminUser(ctx.prisma, {
      name: 'Admin',
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
  });

  afterAll(async () => {
    await ctx.prisma.$disconnect();
  });

  async function createUpcomingEvent(totalSeats: number, ticketPrice = '49.99'): Promise<string> {
    const admin = await loginExistingUser(ctx.app, {
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });

    const res = await admin.agent
      .post('/api/events')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        eventCode: `RACE-${Date.now()}`,
        name: 'Limited Gala',
        description: 'Intimate show',
        venue: 'Main Stage',
        category: 'THEATRE',
        eventDate: '2026-12-30T20:00:00.000Z',
        ticketPrice,
        totalSeats,
      });
    return res.body.data.id as string;
  }

  it('prevents overselling when two users concurrently attempt to book 4 tickets out of 5 remaining seats', async () => {
    const eventId = await createUpcomingEvent(5, '19.99');
    const user1 = await registerAndLoginUser(ctx.app, {
      name: 'User One',
      email: 'u1@venuro.local',
      password: 'Password123!',
    });
    const user2 = await registerAndLoginUser(ctx.app, {
      name: 'User Two',
      email: 'u2@venuro.local',
      password: 'Password123!',
    });

    const [r1, r2] = await Promise.all([
      user1.agent
        .post(`/api/events/${eventId}/book`)
        .set('X-CSRF-Token', user1.csrfToken)
        .send({ tickets: 4 }),
      user2.agent
        .post(`/api/events/${eventId}/book`)
        .set('X-CSRF-Token', user2.csrfToken)
        .send({ tickets: 4 }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const eventInDb = await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(eventInDb.totalSeats).toBe(5);
    expect(eventInDb.availableSeats).toBe(1);

    const confirmed = await ctx.prisma.booking.findMany({
      where: { eventId, status: 'CONFIRMED' },
    });
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]?.ticketCount).toBe(4);
    expect(confirmed[0]?.totalPrice.toString()).toBe('79.96');
  });

  it('handles sequential and concurrent Idempotency-Key replays and rejects mismatched payloads', async () => {
    const eventId = await createUpcomingEvent(10, '25.00');
    const user = await registerAndLoginUser(ctx.app, {
      name: 'Idem User',
      email: 'idem@venuro.local',
      password: 'Password123!',
    });

    const key = 'idem-booking-key-001';
    const [resA, resB] = await Promise.all([
      user.agent
        .post(`/api/events/${eventId}/book`)
        .set('X-CSRF-Token', user.csrfToken)
        .set('Idempotency-Key', key)
        .send({ tickets: 3 }),
      user.agent
        .post(`/api/events/${eventId}/book`)
        .set('X-CSRF-Token', user.csrfToken)
        .set('Idempotency-Key', key)
        .send({ tickets: 3 }),
    ]);

    expect([resA.status, resB.status].every((s) => s === 201)).toBe(true);
    expect(resA.body.data.id).toBe(resB.body.data.id);

    const eventInDb = await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(eventInDb.availableSeats).toBe(7);

    const conflict = await user.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', user.csrfToken)
      .set('Idempotency-Key', key)
      .send({ tickets: 4 });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('IDEMPOTENCY_CONFLICT');
  });

  it('preserves historical booking price snapshot after admin updates event ticketPrice', async () => {
    const admin = await loginExistingUser(ctx.app, {
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
    const user = await registerAndLoginUser(ctx.app, {
      name: 'Price User',
      email: 'price@venuro.local',
      password: 'Password123!',
    });

    const eventId = await createUpcomingEvent(10, '30.00');
    const bookingRes = await user.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', user.csrfToken)
      .send({ tickets: 2 });
    expect(bookingRes.status).toBe(201);
    expect(bookingRes.body.data.unitPrice).toBe('30.00');
    expect(bookingRes.body.data.totalPrice).toBe('60.00');

    await admin.agent
      .put(`/api/events/${eventId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ ticketPrice: '99.00' });

    const myBookings = await user.agent.get('/api/bookings/me');
    expect(myBookings.body.data[0].unitPrice).toBe('30.00');
    expect(myBookings.body.data[0].totalPrice).toBe('60.00');
  });
});
