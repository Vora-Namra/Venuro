import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { ValidationError } from './errors';

const uuidSchema = z.string().uuid();

export function parseUuidParam(value: unknown, label = 'resource'): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) {
    throw new ValidationError(`Invalid ${label} ID format.`);
  }
  return result.data;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  data: T,
  meta?: PaginationMeta,
): Response {
  return res.status(statusCode).json(
    meta
      ? {
          success: true,
          data,
          meta,
        }
      : {
          success: true,
          data,
        },
  );
}

/**
 * Wraps async Express route handlers so rejected promises reach centralized error middleware.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(fn(req, res, next)).catch(next);
  };
}
