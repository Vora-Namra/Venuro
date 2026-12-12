import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError } from '../shared/errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function requireCsrf(csrfCookieName: string): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      return next();
    }

    const cookieToken = req.cookies?.[csrfCookieName] as string | undefined;
    const headerToken = req.header('x-csrf-token');

    if (!cookieToken || !headerToken) {
      return next(new ForbiddenError('Missing CSRF token.', 'CSRF_INVALID'));
    }

    const cookieBuf = Buffer.from(cookieToken);
    const headerBuf = Buffer.from(headerToken);

    if (
      cookieBuf.length !== headerBuf.length ||
      !crypto.timingSafeEqual(cookieBuf, headerBuf)
    ) {
      return next(new ForbiddenError('Invalid CSRF token.', 'CSRF_INVALID'));
    }

    return next();
  };
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString('hex');
}
