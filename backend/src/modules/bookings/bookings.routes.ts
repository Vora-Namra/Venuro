import { Router } from 'express';
import type { AppConfig } from '../../config/env';
import { requireAuth } from '../../middleware/auth';
import { requireCsrf } from '../../middleware/csrf';
import { asyncHandler } from '../../shared/http';
import type { BookingsController } from './bookings.controller';

export function createBookingsRouter(
  controller: BookingsController,
  config: AppConfig,
): Router {
  const router = Router();
  const authenticate = requireAuth(config.JWT_SECRET, config.COOKIE_NAME);
  const csrfProtect = requireCsrf(config.CSRF_COOKIE_NAME);

  router.get('/me', authenticate, asyncHandler(controller.getMyBookings));
  router.post('/:id/cancel', authenticate, csrfProtect, asyncHandler(controller.cancel));

  return router;
}
