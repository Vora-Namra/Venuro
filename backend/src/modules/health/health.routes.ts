import type { PrismaClient } from '@prisma/client';
import { Router } from 'express';
import { sendSuccess } from '../../shared/http';

export function createHealthRouter(prisma: PrismaClient): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    sendSuccess(res, 200, {
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      sendSuccess(res, 200, {
        status: 'ready',
        db: 'up',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        success: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'Database connectivity check failed.',
        },
      });
    }
  });

  return router;
}
