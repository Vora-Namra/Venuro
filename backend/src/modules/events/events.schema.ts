import { EventCategory } from '@prisma/client';
import { z } from 'zod';
import { Money } from '../../shared/money';

const categoryValues = Object.values(EventCategory) as [EventCategory, ...EventCategory[]];

const priceSchema = z.union([z.string(), z.number()]).transform((val, ctx) => {
  try {
    return Money.fromDecimal(val).toDecimalString();
  } catch {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Ticket price must be a non-negative amount with at most 2 decimal places.',
    });
    return z.NEVER;
  }
});

const eventCodeSchema = z
  .string()
  .trim()
  .min(2, 'Event code must be at least 2 characters')
  .max(50, 'Event code must be at most 50 characters')
  .regex(
    /^[A-Za-z0-9_-]+$/,
    'Event code may only contain letters, digits, hyphens, and underscores',
  )
  .transform((val) => val.toUpperCase());

export const createEventSchema = z
  .object({
    eventCode: eventCodeSchema,
    name: z.string().trim().min(2).max(200),
    description: z.string().trim().min(1).max(5000),
    venue: z.string().trim().min(2).max(200),
    category: z.preprocess(
      (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
      z.enum(categoryValues),
    ),
    eventDate: z.coerce.date(),
    ticketPrice: priceSchema,
    totalSeats: z.number().int().min(1, 'Total seats must be at least 1').max(1_000_000),
  })
  .strict();

export const updateEventSchema = z
  .object({
    eventCode: eventCodeSchema.optional(),
    name: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().min(1).max(5000).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z
      .preprocess(
        (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
        z.enum(categoryValues),
      )
      .optional(),
    eventDate: z.coerce.date().optional(),
    ticketPrice: priceSchema.optional(),
    totalSeats: z.number().int().min(1).max(1_000_000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export const addSeatsSchema = z
  .object({
    seats: z
      .number()
      .int('Seats must be a whole number')
      .min(1, 'Must add at least 1 seat')
      .max(1_000_000),
  })
  .strict();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sortBy: z.enum(['eventDate', 'ticketPrice', 'name', 'createdAt']).default('eventDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export const eventSearchSchema = paginationQuerySchema
  .extend({
    q: z.string().trim().max(200).optional(),
    name: z.string().trim().max(200).optional(),
    venue: z.string().trim().max(200).optional(),
    category: z
      .preprocess(
        (val) => (typeof val === 'string' && val.trim() ? val.trim().toUpperCase() : undefined),
        z.enum(categoryValues).optional(),
      )
      .optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    minPrice: priceSchema.optional(),
    maxPrice: priceSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.startDate.getTime() <= data.endDate.getTime();
      }
      return true;
    },
    { message: 'startDate cannot be after endDate', path: ['startDate'] },
  )
  .refine(
    (data) => {
      if (data.minPrice !== undefined && data.maxPrice !== undefined) {
        return (
          Money.fromDecimal(data.minPrice).minorUnits <= Money.fromDecimal(data.maxPrice).minorUnits
        );
      }
      return true;
    },
    { message: 'minPrice cannot exceed maxPrice', path: ['minPrice'] },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type EventSearchQuery = z.infer<typeof eventSearchSchema>;
