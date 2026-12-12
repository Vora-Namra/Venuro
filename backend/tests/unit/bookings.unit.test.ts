import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  bookTicketsSchema,
  buildBookingRequestHash,
  calculateBookingPricing,
  generateBookingReference,
  validateBookingEligibility,
  validateCancellationEligibility,
} from '../../src/modules/bookings/bookings.domain';

describe('Booking domain rules & validation', () => {
  it('validates whole-number ticket counts >= 1', () => {
    expect(bookTicketsSchema.parse({ tickets: 2 }).tickets).toBe(2);
    expect(() => bookTicketsSchema.parse({ tickets: 0 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: -3 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: 1.5 })).toThrow();
  });

  it('computes exact snapshot pricing using Money minor units', () => {
    const pricing = calculateBookingPricing('19.99', 3);
    expect(pricing.unitPrice).toBe('19.99');
    expect(pricing.totalPrice).toBe('59.97');
  });

  it('rejects booking archived, past, or insufficient-seat events', () => {
    const now = new Date('2026-12-20T12:00:00.000Z');
    const future = new Date('2026-12-21T12:00:00.000Z');
    const past = new Date('2026-12-19T12:00:00.000Z');

    expect(() =>
      validateBookingEligibility(
        { status: 'ARCHIVED', eventDate: future, availableSeats: 10 },
        2,
        now,
      ),
    ).toThrow(/archived/i);

    expect(() =>
      validateBookingEligibility(
        { status: 'ACTIVE', eventDate: past, availableSeats: 10 },
        2,
        now,
      ),
    ).toThrow(/started/i);

    expect(() =>
      validateBookingEligibility(
        { status: 'ACTIVE', eventDate: now, availableSeats: 10 },
        2,
        now,
      ),
    ).toThrow(/started/i);

    expect(() =>
      validateBookingEligibility(
        { status: 'ACTIVE', eventDate: future, availableSeats: 1 },
        2,
        now,
      ),
    ).toThrow(/seats/i);
  });

  it('validates cancellation ownership, status, and event start boundary', () => {
    const now = new Date('2026-12-20T12:00:00.000Z');
    const future = new Date('2026-12-21T12:00:00.000Z');
    const past = new Date('2026-12-19T12:00:00.000Z');

    expect(() =>
      validateCancellationEligibility(
        { userId: 'u1', status: 'CONFIRMED', eventDate: future },
        'u2',
        now,
      ),
    ).toThrow(/permission|owner/i);

    expect(() =>
      validateCancellationEligibility(
        { userId: 'u1', status: 'CANCELLED', eventDate: future },
        'u1',
        now,
      ),
    ).toThrow(/already cancelled/i);

    expect(() =>
      validateCancellationEligibility(
        { userId: 'u1', status: 'CONFIRMED', eventDate: past },
        'u1',
        now,
      ),
    ).toThrow(/started/i);
  });

  it('produces deterministic SHA-256 request hashes and formatted booking references', () => {
    const h1 = buildBookingRequestHash('evt-1', 2);
    const h2 = buildBookingRequestHash('evt-1', 2);
    const h3 = buildBookingRequestHash('evt-1', 3);

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toHaveLength(64);

    const ref = generateBookingReference(new Date('2026-12-20T12:00:00.000Z'));
    expect(ref).toMatch(/^VEN-20261220-[A-Z0-9]{6}$/);
  });

  it('property: valid bookings never exceed availableSeats and keep remaining seats non-negative', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 500 }),
        fc.integer({ min: 1, max: 500 }),
        (availableSeats, requested) => {
          const now = new Date('2026-12-20T12:00:00.000Z');
          const future = new Date('2026-12-21T12:00:00.000Z');

          if (requested > availableSeats) {
            expect(() =>
              validateBookingEligibility(
                { status: 'ACTIVE', eventDate: future, availableSeats },
                requested,
                now,
              ),
            ).toThrow();
          } else {
            expect(() =>
              validateBookingEligibility(
                { status: 'ACTIVE', eventDate: future, availableSeats },
                requested,
                now,
              ),
            ).not.toThrow();
            expect(availableSeats - requested).toBeGreaterThanOrEqual(0);
          }
        },
      ),
    );
  });
});
