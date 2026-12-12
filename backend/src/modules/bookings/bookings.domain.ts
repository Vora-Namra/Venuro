import crypto from 'node:crypto';
import type { BookingStatus, EventStatus } from '@prisma/client';
import { z } from 'zod';
import { BusinessRuleError, ConflictError, ForbiddenError } from '../../shared/errors';
import { Money } from '../../shared/money';

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number()
      .int('Ticket quantity must be a whole number.')
      .min(1, 'At least 1 ticket must be booked.')
      .max(1000, 'Cannot book more than 1000 tickets in a single request.'),
  })
  .strict();

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;

export interface BookingPricing {
  unitPrice: string;
  totalPrice: string;
}

export function calculateBookingPricing(
  ticketPriceDecimal: string,
  tickets: number,
): BookingPricing {
  const unit = Money.fromDecimal(ticketPriceDecimal);
  const total = unit.multiply(tickets);
  return {
    unitPrice: unit.toDecimalString(),
    totalPrice: total.toDecimalString(),
  };
}

export interface BookableEventSnapshot {
  status: EventStatus;
  eventDate: Date;
  availableSeats: number;
}

export function validateBookingEligibility(
  event: BookableEventSnapshot,
  requestedTickets: number,
  now: Date,
): void {
  if (event.status !== 'ACTIVE') {
    throw new ConflictError('EVENT_ARCHIVED', 'Archived events cannot be booked.');
  }

  if (event.eventDate.getTime() <= now.getTime()) {
    throw new BusinessRuleError(
      'EVENT_ALREADY_STARTED',
      'Cannot book tickets for an event that has already started.',
    );
  }

  if (event.availableSeats < requestedTickets) {
    throw new ConflictError(
      'INSUFFICIENT_SEATS',
      event.availableSeats === 0
        ? 'This event is sold out (0 seats remaining).'
        : `Insufficient seats: only ${event.availableSeats} remaining.`,
      { availableSeats: event.availableSeats, requestedTickets },
    );
  }
}

export interface CancellableBookingSnapshot {
  userId: string;
  status: BookingStatus;
  eventDate: Date;
}

export function validateCancellationEligibility(
  booking: CancellableBookingSnapshot,
  actorUserId: string,
  now: Date,
): void {
  if (booking.userId !== actorUserId) {
    throw new ForbiddenError(
      'You do not have permission to cancel another user’s booking.',
      'NOT_BOOKING_OWNER',
    );
  }

  if (booking.status !== 'CONFIRMED') {
    throw new ConflictError('BOOKING_ALREADY_CANCELLED', 'This booking is already cancelled.');
  }

  if (booking.eventDate.getTime() <= now.getTime()) {
    throw new BusinessRuleError(
      'EVENT_ALREADY_STARTED',
      'Bookings cannot be cancelled after the event has started.',
    );
  }
}

export function buildBookingRequestHash(eventId: string, tickets: number): string {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ eventId, tickets }))
    .digest('hex');
}

export function generateBookingReference(now: Date): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const randomSuffix = crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  return `VEN-${yyyy}${mm}${dd}-${randomSuffix}`;
}
