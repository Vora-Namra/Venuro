import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { parseEnv } from '../../src/config/env';
import { FixedClock } from '../../src/shared/clock';

const testConfig = parseEnv({
  NODE_ENV: 'test',
  PORT: '4001',
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/venuro_test',
  JWT_SECRET: 'test-secret-minimum-32-characters-long',
  CORS_ORIGIN: 'http://localhost:5173',
});

function createMockPrisma(dbUp = true) {
  return {
    $queryRaw: vi.fn(async () => {
      if (!dbUp) throw new Error('Connection refused');
      return [{ '?column?': 1 }];
    }),
  } as unknown as Parameters<typeof createApp>[0]['prisma'];
}

describe('Express App observability, security headers, and OpenAPI docs', () => {
  it('returns 200 on GET /api/health with X-Correlation-Id and Helmet headers', async () => {
    const app = createApp({
      config: testConfig,
      prisma: createMockPrisma(true),
      clock: new FixedClock(new Date('2026-12-12T12:00:00.000Z')),
    });

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.headers['x-correlation-id']).toBeTruthy();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns 200 on /api/ready when DB is up and 503 when DB probe fails', async () => {
    const appUp = createApp({
      config: testConfig,
      prisma: createMockPrisma(true),
      clock: new FixedClock(new Date('2026-12-12T12:00:00.000Z')),
    });
    const resUp = await request(appUp).get('/api/ready');
    expect(resUp.status).toBe(200);
    expect(resUp.body.data.db).toBe('up');

    const appDown = createApp({
      config: testConfig,
      prisma: createMockPrisma(false),
      clock: new FixedClock(new Date('2026-12-12T12:00:00.000Z')),
    });
    const resDown = await request(appDown).get('/api/ready');
    expect(resDown.status).toBe(503);
    expect(resDown.body.error.code).toBe('DB_UNAVAILABLE');
  });

  it('serves OpenAPI 3.1 JSON spec and structured 404 for unknown routes', async () => {
    const app = createApp({
      config: testConfig,
      prisma: createMockPrisma(true),
      clock: new FixedClock(new Date('2026-12-12T12:00:00.000Z')),
    });

    const specRes = await request(app).get('/api/docs.json');
    expect(specRes.status).toBe(200);
    expect(specRes.body.openapi).toBe('3.1.0');
    expect(specRes.body.paths['/api/events/{id}/book']).toBeDefined();

    const notFound = await request(app).get('/api/does-not-exist');
    expect(notFound.status).toBe(404);
    expect(notFound.body.success).toBe(false);
    expect(notFound.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
