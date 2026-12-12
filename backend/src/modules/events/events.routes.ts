import { Router, type RequestHandler } from 'express';
import type { AppConfig } from '../../config/env';
import { requireAuth, requireRole } from '../../middleware/auth';
import { requireCsrf } from '../../middleware/csrf';
import { validateBody, validateQuery } from '../../middleware/validate';
import { asyncHandler } from '../../shared/http';
import type { AdminController } from '../admin/admin.controller';
import type { BookingsController } from '../bookings/bookings.controller';
import { bookTicketsSchema } from '../bookings/bookings.domain';
import type { EventsController } from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  eventSearchSchema,
  paginationQuerySchema,
  updateEventSchema,
} from './events.schema';

export function createEventsRouter(
  eventsController: EventsController,
  bookingsController: BookingsController,
  adminController: AdminController,
  config: AppConfig,
  bookingRateLimiter: RequestHandler,
): Router {
  const router = Router();
  const authenticate = requireAuth(config.JWT_SECRET, config.COOKIE_NAME);
  const requireAdmin = requireRole('ADMIN');
  const csrfProtect = requireCsrf(config.CSRF_COOKIE_NAME);

  // Public discovery & search (registered before /:id)
  router.get('/', validateQuery(paginationQuerySchema), asyncHandler(eventsController.list));
  router.get('/search', validateQuery(eventSearchSchema), asyncHandler(eventsController.search));

  // Admin list all (including archived & past)
  router.get(
    '/admin/all',
    authenticate,
    requireAdmin,
    validateQuery(paginationQuerySchema),
    asyncHandler(eventsController.listAdmin),
  );

  router.get('/:id', asyncHandler(eventsController.getById));
  router.get(
    '/:id/bookings',
    authenticate,
    requireAdmin,
    asyncHandler(adminController.getEventBookings),
  );

  // Admin mutations
  router.post(
    '/',
    authenticate,
    requireAdmin,
    csrfProtect,
    validateBody(createEventSchema),
    asyncHandler(eventsController.create),
  );
  router.put(
    '/:id',
    authenticate,
    requireAdmin,
    csrfProtect,
    validateBody(updateEventSchema),
    asyncHandler(eventsController.update),
  );
  router.delete(
    '/:id',
    authenticate,
    requireAdmin,
    csrfProtect,
    asyncHandler(eventsController.remove),
  );
  router.post(
    '/:id/add-seats',
    authenticate,
    requireAdmin,
    csrfProtect,
    validateBody(addSeatsSchema),
    asyncHandler(eventsController.addSeats),
  );

  // Authenticated booking creation
  router.post(
    '/:id/book',
    authenticate,
    csrfProtect,
    bookingRateLimiter,
    validateBody(bookTicketsSchema),
    asyncHandler(bookingsController.book),
  );

  return router;
}
