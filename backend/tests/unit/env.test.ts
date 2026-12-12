import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env';

describe('Environment configuration validation', () => {
  const validEnv = {
    NODE_ENV: 'test',
    PORT: '4000',
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/venuro_dev',
    DIRECT_URL: 'postgresql://postgres:postgres@localhost:5432/venuro_dev',
    JWT_SECRET: 'a-very-secure-jwt-secret-of-at-least-32-chars',
    JWT_EXPIRES_IN: '1d',
    COOKIE_NAME: 'auth_token',
    CSRF_COOKIE_NAME: 'csrf_token',
    COOKIE_SECURE: 'false',
    COOKIE_SAME_SITE: 'lax',
    CORS_ORIGIN: 'http://localhost:5173',
  };

  it('parses valid environment variables into typed config', () => {
    const config = parseEnv(validEnv);
    expect(config.PORT).toBe(4000);
    expect(config.COOKIE_SECURE).toBe(false);
    expect(config.COOKIE_SAME_SITE).toBe('lax');
  });

  it('rejects short JWT_SECRET, invalid DATABASE_URL, and SameSite=none without COOKIE_SECURE', () => {
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: 'short' })).toThrow();
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: 'not-a-url' })).toThrow();
    expect(() =>
      parseEnv({ ...validEnv, COOKIE_SAME_SITE: 'none', COOKIE_SECURE: 'false' }),
    ).toThrow();
    expect(
      parseEnv({ ...validEnv, COOKIE_SAME_SITE: 'none', COOKIE_SECURE: 'true' }).COOKIE_SECURE,
    ).toBe(true);
  });
});
