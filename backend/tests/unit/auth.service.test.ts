import { describe, expect, it, vi } from 'vitest';
import { hashPassword } from '../../src/modules/auth/auth.crypto';
import { AuthService } from '../../src/modules/auth/auth.service';
import type { AuthRepository, UserRecord } from '../../src/modules/auth/auth.repository';
import { ConflictError, UnauthorizedError } from '../../src/shared/errors';

function createInMemoryAuthRepo(initial: UserRecord[] = []): AuthRepository {
  const users = [...initial];
  return {
    findByEmail: vi.fn(async (email: string) => users.find((u) => u.email === email) ?? null),
    findById: vi.fn(async (id: string) => users.find((u) => u.id === id) ?? null),
    createUser: vi.fn(async (data) => {
      const record: UserRecord = {
        id: `user-${users.length + 1}`,
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
        createdAt: new Date('2026-12-12T00:00:00.000Z'),
      };
      users.push(record);
      return record;
    }),
  };
}

describe('AuthService', () => {
  const jwtConfig = { secret: 'test-secret-minimum-32-characters-long', expiresIn: '1h' };

  it('registers a USER, hashes password, and strips passwordHash from returned DTO', async () => {
    const repo = createInMemoryAuthRepo();
    const service = new AuthService(repo, jwtConfig);

    const result = await service.register({
      name: 'Alice',
      email: 'alice@venuro.local',
      password: 'Password123!',
    });

    expect(result.user.role).toBe('USER');
    expect(result.user.email).toBe('alice@venuro.local');
    expect('passwordHash' in result.user).toBe(false);
    expect(result.accessToken.length).toBeGreaterThan(20);
  });

  it('rejects duplicate email registration with ConflictError', async () => {
    const repo = createInMemoryAuthRepo([
      {
        id: 'u1',
        name: 'Alice',
        email: 'alice@venuro.local',
        passwordHash: await hashPassword('Password123!'),
        role: 'USER',
        createdAt: new Date(),
      },
    ]);
    const service = new AuthService(repo, jwtConfig);

    await expect(
      service.register({
        name: 'Alice 2',
        email: 'alice@venuro.local',
        password: 'Password123!',
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('logs in valid user and rejects wrong password with generic UnauthorizedError', async () => {
    const repo = createInMemoryAuthRepo([
      {
        id: 'u1',
        name: 'Bob',
        email: 'bob@venuro.local',
        passwordHash: await hashPassword('CorrectPass123!'),
        role: 'USER',
        createdAt: new Date(),
      },
    ]);
    const service = new AuthService(repo, jwtConfig);

    const ok = await service.login({ email: 'bob@venuro.local', password: 'CorrectPass123!' });
    expect(ok.user.id).toBe('u1');
    expect('passwordHash' in ok.user).toBe(false);

    await expect(
      service.login({ email: 'bob@venuro.local', password: 'WrongPassword!' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      service.login({ email: 'nobody@venuro.local', password: 'CorrectPass123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
