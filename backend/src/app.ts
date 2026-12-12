import type { PrismaClient } from '@prisma/client';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import type { AppConfig } from './config/env';
import { openApiSpec } from './docs/openapi';
import { correlationIdMiddleware } from './middleware/correlationId';
import { errorHandler } from './middleware/errorHandler';
import { createRateLimiter } from './middleware/rateLimit';
import { AdminController } from './modules/admin/admin.controller';
import { PrismaAdminRepository } from './modules/admin/admin.repository';
import { createAdminRouter } from './modules/admin/admin.routes';
import { AdminService } from './modules/admin/admin.service';
import { AuthController } from './modules/auth/auth.controller';
import { PrismaAuthRepository } from './modules/auth/auth.repository';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { BookingsController } from './modules/bookings/bookings.controller';
import { PrismaBookingsRepository } from './modules/bookings/bookings.repository';
import { createBookingsRouter } from './modules/bookings/bookings.routes';
import { BookingsService } from './modules/bookings/bookings.service';
import { EventsController } from './modules/events/events.controller';
import { PrismaEventsRepository } from './modules/events/events.repository';
import { createEventsRouter } from './modules/events/events.routes';
import { EventsService } from './modules/events/events.service';
import { createHealthRouter } from './modules/health/health.routes';
import { SystemClock, type Clock } from './shared/clock';
import { ForbiddenError } from './shared/errors';
import { logger } from './shared/logger';
import { extractSchemaName } from './shared/prisma';

export interface CreateAppDeps {
  config: AppConfig;
  prisma: PrismaClient;
  clock?: Clock;
}

export function createApp({ config, prisma, clock = new SystemClock() }: CreateAppDeps): Express {
  const app = express();
  const isRateLimitEnabled = config.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(correlationIdMiddleware);
  app.use(helmet());

  const allowedOrigins = config.CORS_ORIGIN.split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new ForbiddenError('Origin not allowed by CORS.', 'CORS_FORBIDDEN'));
      },
      credentials: true,
    }),
  );

  app.use(
    pinoHttp({
      logger,
      customProps: (req) => ({ correlationId: req.correlationId }),
      autoLogging: config.NODE_ENV !== 'test',
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    enabled: isRateLimitEnabled,
  });

  const bookingRateLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 30,
    enabled: isRateLimitEnabled,
  });

  // Composition root
  const dbSchema = extractSchemaName(config.DATABASE_URL);
  const authRepo = new PrismaAuthRepository(prisma);
  const authService = new AuthService(authRepo, {
    secret: config.JWT_SECRET,
    expiresIn: config.JWT_EXPIRES_IN,
  });
  const authController = new AuthController(authService, config);

  const eventsRepo = new PrismaEventsRepository(prisma, dbSchema);
  const eventsService = new EventsService(eventsRepo, clock);
  const eventsController = new EventsController(eventsService);

  const bookingsRepo = new PrismaBookingsRepository(prisma, dbSchema);
  const bookingsService = new BookingsService(bookingsRepo, clock);
  const bookingsController = new BookingsController(bookingsService);

  const adminRepo = new PrismaAdminRepository(prisma);
  const adminService = new AdminService(adminRepo);
  const adminController = new AdminController(adminService);

  // Routes
  app.use('/api', createHealthRouter(prisma));
  app.use('/api/auth', createAuthRouter(authController, config, authRateLimiter));
  app.use(
    '/api/events',
    createEventsRouter(
      eventsController,
      bookingsController,
      adminController,
      config,
      bookingRateLimiter,
    ),
  );
  app.use('/api/bookings', createBookingsRouter(bookingsController, config));
  app.use('/api/admin', createAdminRouter(adminController, config));

  // OpenAPI Docs
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // 404 fallback
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'The requested API endpoint does not exist.',
      },
    });
  });

  app.use(errorHandler);
  return app;
}
