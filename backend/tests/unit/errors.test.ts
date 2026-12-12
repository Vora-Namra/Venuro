import { describe, expect, it } from 'vitest';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../src/shared/errors';

describe('Domain AppError hierarchy', () => {
  it('constructs structured domain errors with status codes and error codes', () => {
    const err = new ConflictError('INSUFFICIENT_SEATS', 'Only 2 seats remain.');
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe('INSUFFICIENT_SEATS');
    expect(err.message).toBe('Only 2 seats remain.');
  });

  it('exposes standard HTTP error subclasses', () => {
    expect(new ValidationError('Invalid input', { field: 'tickets' }).statusCode).toBe(400);
    expect(new UnauthorizedError().statusCode).toBe(401);
    expect(new ForbiddenError().statusCode).toBe(403);
    expect(new NotFoundError('EVENT_NOT_FOUND', 'Event not found').statusCode).toBe(404);
  });
});
