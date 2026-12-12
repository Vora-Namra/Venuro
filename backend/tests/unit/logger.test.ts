import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createLogger } from '../../src/shared/logger';

describe('Structured logger sensitive-data redaction', () => {
  it('redacts passwords, authorization headers, cookies, and tokens from log output', () => {
    const chunks: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk.toString());
        callback();
      },
    });

    const logger = createLogger({ level: 'info', destination: stream });
    logger.info(
      {
        password: 'SuperSecretPassword123!',
        passwordHash: '$argon2id$secret',
        token: 'jwt.secret.token',
        req: {
          headers: {
            authorization: 'Bearer secret-jwt',
            cookie: 'auth_token=secret-cookie',
          },
        },
        email: 'alice@example.com',
      },
      'Auth attempt',
    );

    const output = chunks.join('');
    expect(output).not.toContain('SuperSecretPassword123!');
    expect(output).not.toContain('$argon2id$secret');
    expect(output).not.toContain('jwt.secret.token');
    expect(output).not.toContain('Bearer secret-jwt');
    expect(output).not.toContain('auth_token=secret-cookie');
    expect(output).toContain('[Redacted]');
    expect(output).toContain('alice@example.com');
  });
});
