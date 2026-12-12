import { Router } from 'express';
import type { AppConfig } from '../../config/env';
import { requireAuth, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../shared/http';
import type { AdminController } from './admin.controller';

export function createAdminRouter(controller: AdminController, config: AppConfig): Router {
  const router = Router();
  const authenticate = requireAuth(config.JWT_SECRET, config.COOKIE_NAME);
  const requireAdmin = requireRole('ADMIN');

  router.use(authenticate, requireAdmin);
  router.get('/users', asyncHandler(controller.listUsers));

  return router;
}
