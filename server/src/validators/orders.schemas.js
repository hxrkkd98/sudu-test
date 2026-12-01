import { z } from 'zod';
import { API_STATUSES } from '../services/orders.mapper.js';

// Removes control characters and collapses runs of whitespace.
// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const sanitize = (s) => s.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();

// ISO-8601 calendar date ("2026-12-31") or date-time ("2026-12-31T08:00:00Z").
// Only the calendar date is kept, because due dates are stored as DATE.
const isoDate = z
  .string({ error: 'dueDate is required' })
  .trim()
  .refine((s) => /^\d{4}-\d{2}-\d{2}(T.*)?$/.test(s), 'dueDate must be an ISO-8601 date (YYYY-MM-DD)')
  .transform((s) => s.slice(0, 10))
  .refine((d) => {
    const parsed = new Date(`${d}T00:00:00Z`);
    // Round-trip check rejects impossible dates such as 2026-02-30.
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === d;
  }, 'dueDate is not a valid calendar date');

export const createOrderBody = z.object({
  productName: z
    .string({ error: 'productName is required' })
    .transform(sanitize)
    .pipe(z.string().min(1, 'productName must not be empty').max(200, 'productName is too long')),
  quantity: z
    .number({ error: 'quantity must be a number' })
    .int('quantity must be an integer')
    .positive('quantity must be greater than 0')
    .max(1_000_000, 'quantity must be at most 1,000,000'),
  dueDate: isoDate,
});

export const updateOrderBody = z.object({
  status: z.enum(API_STATUSES, { error: `status must be one of: ${API_STATUSES.join(', ')}` }),
});

export const orderIdParams = z.object({
  id: z.coerce.number().int().positive('id must be a positive integer'),
});

export const listOrdersQuery = z.object({
  status: z.enum(API_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  sort: z.enum(['dueDate', 'createdAt', 'id']).default('dueDate'),
  order: z.enum(['asc', 'desc']).default('asc'),
});
