import type { Role } from '@prisma/client';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { verifyAccessToken } from '../modules/auth/auth.jwt';
import { ForbiddenError, UnauthorizedError } from '../shared/errors';

export function requireAuth(jwtSecret: string, cookieName: string): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const cookieToken = req.cookies?.[cookieName] as string | undefined;
    const authHeader = req.header('authorization');
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const token = cookieToken || bearerToken;

    if (!token) {
      return next(new UnauthorizedError('Authentication token is missing.'));
    }

    try {
      const payload = verifyAccessToken(token, jwtSecret);
      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };
      return next();
    } catch {
      return next(new UnauthorizedError('Authentication token is invalid or expired.'));
    }
  };
}

export function requireRole(...allowedRoles: Role[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions for this resource.'));
    }
    return next();
  };
}
