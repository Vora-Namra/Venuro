import type { Request, Response } from 'express';
import { z } from 'zod';
import { UnauthorizedError, ValidationError } from '../../shared/errors';
import { parseUuidParam, sendSuccess } from '../../shared/http';
import { logger } from '../../shared/logger';
import type { BookTicketsInput } from './bookings.domain';
import type { BookingsService } from './bookings.service';

const myBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const eventId = parseUuidParam(req.params.id, 'event');
    const body = req.body as BookTicketsInput;
    const rawKey = req.header('idempotency-key')?.trim();
    if (rawKey && rawKey.length > 128) {
      throw new ValidationError('Idempotency-Key must be at most 128 characters.');
    }

    try {
      const result = await this.bookingsService.bookTickets({
        userId: req.user.id,
        eventId,
        tickets: body.tickets,
        ...(rawKey ? { idempotencyKey: rawKey } : {}),
      });

      if (result.replayed) {
        res.setHeader('Idempotency-Replayed', 'true');
      }
      sendSuccess(res, result.statusCode, {
        ...result.booking,
        replayed: result.replayed,
      });
    } catch (err) {
      logger.warn(
        {
          correlationId: req.correlationId,
          userId: req.user.id,
          eventId,
          tickets: body.tickets,
          errCode: err instanceof Error ? err.name : 'UNKNOWN',
        },
        'Booking attempt failed or conflicted',
      );
      throw err;
    }
  };

  getMyBookings = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const { page, limit } = myBookingsQuerySchema.parse(req.query);
    const result = await this.bookingsService.getMyBookings(req.user.id, page, limit);
    sendSuccess(res, 200, result.items, result.meta);
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const bookingId = parseUuidParam(req.params.id, 'booking');
    try {
      const cancelled = await this.bookingsService.cancelBooking(bookingId, req.user.id);
      sendSuccess(res, 200, cancelled);
    } catch (err) {
      logger.warn(
        {
          correlationId: req.correlationId,
          userId: req.user.id,
          bookingId,
        },
        'Booking cancellation failed',
      );
      throw err;
    }
  };
}
