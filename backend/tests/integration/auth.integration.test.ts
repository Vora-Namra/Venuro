import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { seedAdminUser } from '../../prisma/seed';
import { createTestContext, registerAndLoginUser, resetDatabase } from '../helpers/testDb';

describe('Auth & RBAC Integration (PostgreSQL)', () => {
  const ctx = createTestContext();

  beforeAll(async () => {
    await ctx.prisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma, ctx.schema);
  });

  afterAll(async () => {
    await ctx.prisma.$disconnect();
  });

  it('registers USER, sets HttpOnly cookie, prevents duplicate email, and blocks role escalation', async () => {
    const res = await request(ctx.app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@venuro.local',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('USER');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.includes('HttpOnly') && c.includes('auth_token='))).toBe(true);

    const dup = await request(ctx.app).post('/api/auth/register').send({
      name: 'Alice Dup',
      email: 'ALICE@venuro.local',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);

    const escalation = await request(ctx.app).post('/api/auth/register').send({
      name: 'Mallory',
      email: 'mallory@venuro.local',
      password: 'Password123!',
      role: 'ADMIN',
    });
    expect(escalation.status).toBe(400);
  });

  it('seeds admin idempotently and enforces ADMIN role on protected endpoints', async () => {
    await seedAdminUser(ctx.prisma, {
      name: 'Admin',
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });
    await seedAdminUser(ctx.prisma, {
      name: 'Admin',
      email: 'admin@venuro.local',
      password: 'AdminPassword123!',
    });

    const admins = await ctx.prisma.user.findMany({ where: { email: 'admin@venuro.local' } });
    expect(admins).toHaveLength(1);
    expect(admins[0]?.role).toBe('ADMIN');

    const userSession = await registerAndLoginUser(ctx.app, {
      name: 'Regular',
      email: 'user@venuro.local',
      password: 'Password123!',
    });

    const forbidden = await userSession.agent
      .post('/api/events')
      .set('X-CSRF-Token', userSession.csrfToken)
      .send({
        eventCode: 'FORB-1',
        name: 'Blocked Event',
        description: 'Desc',
        venue: 'Hall',
        category: 'CONCERT',
        eventDate: '2026-12-25T18:00:00.000Z',
        ticketPrice: '50.00',
        totalSeats: 10,
      });

    expect(forbidden.status).toBe(403);
  });
});
