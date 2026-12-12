import { Router, type RequestHandler } from 'express';
import type { AppConfig } from '../../config/env';
import { requireAuth } from '../../middleware/auth';
import { requireCsrf } from '../../middleware/csrf';
import { validateBody } from '../../middleware/validate';
import { asyncHandler } from '../../shared/http';
import type { AuthController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schema';

export function createAuthRouter(
  controller: AuthController,
  config: AppConfig,
  authRateLimiter: RequestHandler,
): Router {
  const router = Router();
  const authenticate = requireAuth(config.JWT_SECRET, config.COOKIE_NAME);
  const csrfProtect = requireCsrf(config.CSRF_COOKIE_NAME);

  router.get('/csrf', controller.csrf);
  router.post(
    '/register',
    authRateLimiter,
    validateBody(registerSchema),
    asyncHandler(controller.register),
  );
  router.post('/login', authRateLimiter, validateBody(loginSchema), asyncHandler(controller.login));
  router.post('/logout', authenticate, csrfProtect, controller.logout);
  router.get('/me', authenticate, asyncHandler(controller.me));

  return router;
}
