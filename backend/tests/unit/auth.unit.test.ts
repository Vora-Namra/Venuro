import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../src/modules/auth/auth.crypto';
import { signAccessToken, verifyAccessToken } from '../../src/modules/auth/auth.jwt';
import { loginSchema, registerSchema } from '../../src/modules/auth/auth.schema';

describe('Auth crypto & JWT', () => {
  it('hashes passwords with Argon2id and verifies matching/non-matching passwords', async () => {
    const hash = await hashPassword('StrongPass123!');
    expect(hash).toContain('$argon2id$');
    expect(hash).not.toContain('StrongPass123!');

    expect(await verifyPassword(hash, 'StrongPass123!')).toBe(true);
    expect(await verifyPassword(hash, 'WrongPass123!')).toBe(false);
  });

  it('signs and verifies JWT payloads and rejects tampered or expired tokens', () => {
    const secret = 'test-secret-minimum-32-characters-long';
    const token = signAccessToken(
      { sub: 'user-123', email: 'alice@venuro.local', role: 'USER' },
      secret,
      '1h',
    );

    const decoded = verifyAccessToken(token, secret);
    expect(decoded.sub).toBe('user-123');
    expect(decoded.role).toBe('USER');

    expect(() => verifyAccessToken(token, 'wrong-secret-minimum-32-characters-long')).toThrow();

    const expired = signAccessToken(
      { sub: 'user-123', email: 'alice@venuro.local', role: 'USER' },
      secret,
      '-1s',
    );
    expect(() => verifyAccessToken(expired, secret)).toThrow();
  });
});

describe('Auth validation schemas', () => {
  it('normalizes email and rejects client-supplied role field (mass-assignment protection)', () => {
    const valid = registerSchema.parse({
      name: '  Alice Smith  ',
      email: '  Alice@Example.COM ',
      password: 'Password123!',
    });
    expect(valid.name).toBe('Alice Smith');
    expect(valid.email).toBe('alice@example.com');

    // Strict schema must reject extra "role" field
    expect(() =>
      registerSchema.parse({
        name: 'Mallory',
        email: 'mallory@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      }),
    ).toThrow();
  });

  it('requires valid email and non-empty password on login', () => {
    const parsed = loginSchema.parse({
      email: 'USER@venuro.local',
      password: 'Password123!',
    });
    expect(parsed.email).toBe('user@venuro.local');
    expect(() => loginSchema.parse({ email: 'bad', password: '' })).toThrow();
  });
});
