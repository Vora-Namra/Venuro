import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const headerId = req.header('x-correlation-id');
  const correlationId =
    headerId && headerId.trim().length > 0 && headerId.length <= 128
      ? headerId.trim()
      : crypto.randomUUID();

  req.correlationId = correlationId;
  res.setHeader('X-Correlation-Id', correlationId);
  next();
}
