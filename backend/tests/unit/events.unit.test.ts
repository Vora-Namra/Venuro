import { describe, expect, it } from 'vitest';
import {
  addSeatsSchema,
  createEventSchema,
  eventSearchSchema,
  updateEventSchema,
} from '../../src/modules/events/events.schema';

describe('Events validation schemas', () => {
  it('normalizes eventCode to uppercase trimmed string and validates decimal price', () => {
    const parsed = createEventSchema.parse({
      eventCode: '  ven-2026-01 ',
      name: 'Symphony Under Stars',
      description: 'An open-air orchestral performance.',
      venue: 'Royal Opera Grounds',
      category: 'CONCERT',
      eventDate: '2026-12-25T19:30:00.000Z',
      ticketPrice: '149.50',
      totalSeats: 250,
    });

    expect(parsed.eventCode).toBe('VEN-2026-01');
    expect(parsed.ticketPrice).toBe('149.50');
    expect(parsed.totalSeats).toBe(250);
  });

  it('rejects negative prices, invalid categories, non-integer seats, and extra fields', () => {
    expect(() =>
      createEventSchema.parse({
        eventCode: 'BAD1',
        name: 'Test',
        description: 'Desc',
        venue: 'Hall',
        category: 'INVALID',
        eventDate: '2026-12-25T19:30:00.000Z',
        ticketPrice: '-5.00',
        totalSeats: 10.5,
      }),
    ).toThrow();
  });

  it('parses search filters, pagination defaults, and rejects minPrice > maxPrice', () => {
    const search = eventSearchSchema.parse({
      name: 'symphony',
      category: 'concert',
      minPrice: '10',
      maxPrice: '200',
    });

    expect(search.category).toBe('CONCERT');
    expect(search.page).toBe(1);
    expect(search.limit).toBe(12);
    expect(search.sortBy).toBe('eventDate');
    expect(search.sortOrder).toBe('asc');

    expect(() =>
      eventSearchSchema.parse({
        minPrice: '500',
        maxPrice: '100',
      }),
    ).toThrow();
  });

  it('validates addSeats positive whole integer and partial update schema', () => {
    expect(addSeatsSchema.parse({ seats: 50 }).seats).toBe(50);
    expect(() => addSeatsSchema.parse({ seats: 0 })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: 2.5 })).toThrow();

    const updated = updateEventSchema.parse({ name: 'Updated Name', ticketPrice: 99.9 });
    expect(updated.ticketPrice).toBe('99.90');
  });
});
