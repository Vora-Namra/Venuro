import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../shared/errors';
import { logger } from '../shared/logger';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const correlationId = req.correlationId;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
        ...(correlationId ? { correlationId } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details: {
          issues: err.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        ...(correlationId ? { correlationId } : {}),
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    res.status(503).json({
      success: false,
      error: {
        code: 'DB_UNAVAILABLE',
        message: 'Database service is temporarily unavailable.',
        ...(correlationId ? { correlationId } : {}),
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        success: false,
        error: {
          code: 'UNIQUE_CONSTRAINT_VIOLATION',
          message: 'A resource with the same unique identifier already exists.',
          ...(correlationId ? { correlationId } : {}),
        },
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Requested resource was not found.',
          ...(correlationId ? { correlationId } : {}),
        },
      });
      return;
    }
    if (err.code === 'P2021' || err.code === 'P2022') {
      res.status(503).json({
        success: false,
        error: {
          code: 'DB_SCHEMA_NOT_READY',
          message: 'Database schema is not initialized. Please run migrations.',
          ...(correlationId ? { correlationId } : {}),
        },
      });
      return;
    }
  }

  logger.error(
    {
      err,
      correlationId,
      method: req.method,
      path: req.originalUrl,
    },
    'Unhandled backend exception',
  );

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
      ...(correlationId ? { correlationId } : {}),
    },
  });
}
