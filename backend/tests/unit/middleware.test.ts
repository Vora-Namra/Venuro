import express from 'express';
import cookieParser from 'cookie-parser';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireAuth, requireRole } from '../../src/middleware/auth';
import { requireCsrf } from '../../src/middleware/csrf';
import { validateBody } from '../../src/middleware/validate';
import { signAccessToken } from '../../src/modules/auth/auth.jwt';

const SECRET = 'test-secret-minimum-32-characters-long';

function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.get('/public', (_req, res) => res.json({ ok: true }));
  app.get('/protected', requireAuth(SECRET, 'auth_token'), (req, res) =>
    res.json({ user: req.user }),
  );
  app.post(
    '/admin-action',
    requireAuth(SECRET, 'auth_token'),
    requireRole('ADMIN'),
    requireCsrf('csrf_token'),
    validateBody(z.object({ count: z.number().int().min(1) }).strict()),
    (req, res) => res.json({ count: req.body.count }),
  );
  app.get('/db-down', () => {
    throw new Prisma.PrismaClientInitializationError('Can not reach DB', '6.0.0');
  });

  app.use(errorHandler);
  return app;
}

describe('Auth, RBAC, CSRF, and validation middleware', () => {
  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const app = buildTestApp();
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects non-admin users on admin routes with 403', async () => {
    const app = buildTestApp();
    const token = signAccessToken(
      { sub: 'u1', email: 'u@venuro.local', role: 'USER' },
      SECRET,
      '1h',
    );
    const res = await request(app)
      .post('/admin-action')
      .set('Cookie', [`auth_token=${token}`, 'csrf_token=abc'])
      .set('X-CSRF-Token', 'abc')
      .send({ count: 5 });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects mutating requests without matching CSRF cookie and header', async () => {
    const app = buildTestApp();
    const token = signAccessToken(
      { sub: 'a1', email: 'admin@venuro.local', role: 'ADMIN' },
      SECRET,
      '1h',
    );
    const res = await request(app)
      .post('/admin-action')
      .set('Cookie', [`auth_token=${token}`, 'csrf_token=abc'])
      .set('X-CSRF-Token', 'wrong')
      .send({ count: 5 });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_INVALID');
  });

  it('allows valid admin request with matching CSRF token and valid body', async () => {
    const app = buildTestApp();
    const token = signAccessToken(
      { sub: 'a1', email: 'admin@venuro.local', role: 'ADMIN' },
      SECRET,
      '1h',
    );
    const res = await request(app)
      .post('/admin-action')
      .set('Cookie', [`auth_token=${token}`, 'csrf_token=secret-csrf'])
      .set('X-CSRF-Token', 'secret-csrf')
      .send({ count: 10 });

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(10);
  });

  it('returns 400 VALIDATION_ERROR on invalid request payload', async () => {
    const app = buildTestApp();
    const token = signAccessToken(
      { sub: 'a1', email: 'admin@venuro.local', role: 'ADMIN' },
      SECRET,
      '1h',
    );
    const res = await request(app)
      .post('/admin-action')
      .set('Cookie', [`auth_token=${token}`, 'csrf_token=secret-csrf'])
      .set('X-CSRF-Token', 'secret-csrf')
      .send({ count: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 503 DB_UNAVAILABLE on PrismaClientInitializationError', async () => {
    const app = buildTestApp();
    const res = await request(app).get('/db-down');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('DB_UNAVAILABLE');
  });
});
