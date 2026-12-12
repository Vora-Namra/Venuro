import type { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'node:path';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { parseEnv } from '../../src/config/env';
import { FixedClock } from '../../src/shared/clock';
import { createPrismaClient, extractSchemaName } from '../../src/shared/prisma';

dotenv.config({ path: path.resolve(__dirname, '../../.env.test') });

export function createTestContext() {
  const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('TEST_DATABASE_URL or DATABASE_URL must be set for integration tests.');
  }

  const config = parseEnv({
    ...process.env,
    NODE_ENV: 'test',
    DATABASE_URL: databaseUrl,
    JWT_SECRET: process.env.JWT_SECRET ?? 'venuro-test-secret-minimum-32-characters-long',
  });

  const prisma = createPrismaClient(databaseUrl);
  const schema = extractSchemaName(databaseUrl);
  const clock = new FixedClock(new Date('2026-12-12T12:00:00.000Z'));
  const app = createApp({ config, prisma, clock });

  return { prisma, schema, clock, app, config };
}

export async function resetDatabase(prisma: PrismaClient, schema = 'venuro_test'): Promise<void> {
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE "${schema}"."idempotency_records", "${schema}"."bookings", "${schema}"."events", "${schema}"."users" RESTART IDENTITY CASCADE;`,
  );
}

export interface SessionAgent {
  agent: ReturnType<typeof request.agent>;
  csrfToken: string;
  userId: string;
}

export async function registerAndLoginUser(
  app: Express,
  data: { name: string; email: string; password: string },
): Promise<SessionAgent> {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send(data);
  if (res.status !== 201) {
    throw new Error(`Failed to register test user: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    agent,
    csrfToken: res.body.data.csrfToken as string,
    userId: res.body.data.user.id as string,
  };
}

export async function loginExistingUser(
  app: Express,
  data: { email: string; password: string },
): Promise<SessionAgent> {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send(data);
  if (res.status !== 200) {
    throw new Error(`Failed to login test user: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    agent,
    csrfToken: res.body.data.csrfToken as string,
    userId: res.body.data.user.id as string,
  };
}
