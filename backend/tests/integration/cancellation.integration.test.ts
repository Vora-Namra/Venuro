import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedAdminUser } from '../../prisma/seed';
import {
  createTestContext,
  loginExistingUser,
  registerAndLoginUser,
  resetDatabase,
} from '../helpers/testDb';

describe('Booking Cancellation & Concurrent Restoration Integration (PostgreSQL)', () => {
  const ctx = createTestContext();

  beforeAll(async () => {
    await ctx.prisma.$connect();
  });

  beforeEach(async () => {
    ctx.clock.setNow(new Date('2026-12-12T12:00:00.000Z'));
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

  it('restores seats exactly once under concurrent cancellation and blocks other users or past events', async () => {
    const admin = await loginExistingUser(ctx.app, {
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
    const owner = await registerAndLoginUser(ctx.app, {
      name: 'Owner',
      email: 'owner@venuro.local',
      password: 'Password123!',
    });
    const stranger = await registerAndLoginUser(ctx.app, {
      name: 'Stranger',
      email: 'stranger@venuro.local',
      password: 'Password123!',
    });

    const evtRes = await admin.agent
      .post('/api/events')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        eventCode: 'CANC-01',
        name: 'Jazz Gala',
        description: 'Live show',
        venue: 'Hall A',
        category: 'CONCERT',
        eventDate: '2026-12-20T18:00:00.000Z',
        ticketPrice: '50.00',
        totalSeats: 10,
      });
    const eventId = evtRes.body.data.id as string;

    const bookRes = await owner.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', owner.csrfToken)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.data.id as string;

    const forbidden = await stranger.agent
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('X-CSRF-Token', stranger.csrfToken);
    expect(forbidden.status).toBe(403);

    const [c1, c2] = await Promise.all([
      owner.agent
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('X-CSRF-Token', owner.csrfToken),
      owner.agent
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('X-CSRF-Token', owner.csrfToken),
    ]);

    expect([c1.status, c2.status].sort()).toEqual([200, 409]);

    const eventAfter = await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(eventAfter.availableSeats).toBe(10);

    // Past-event cancellation boundary check via Clock
    const bookRes2 = await owner.agent
      .post(`/api/events/${eventId}/book`)
      .set('X-CSRF-Token', owner.csrfToken)
      .send({ tickets: 2 });
    const booking2Id = bookRes2.body.data.id as string;

    ctx.clock.setNow(new Date('2026-12-20T18:00:00.000Z'));
    const lateCancel = await owner.agent
      .post(`/api/bookings/${booking2Id}/cancel`)
      .set('X-CSRF-Token', owner.csrfToken);
    expect(lateCancel.status).toBe(400);
    expect(lateCancel.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });
});
