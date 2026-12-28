import { z } from 'zod';

const isoDateOrYmd = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}(T.*)?$/, 'Date must be YYYY-MM-DD or ISO datetime');

export const analyticsDateQuerySchema = z.object({
  range: z
    .enum(['today', '7d', '30d', '90d', 'year', 'custom'])
    .default('30d'),
  interval: z.enum(['day', 'week', 'month']).default('day'),
  startDate: isoDateOrYmd.optional(),
  endDate: isoDateOrYmd.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const reportParamsSchema = z.object({
  type: z.enum(['sales', 'orders', 'products', 'inventory', 'customers', 'payments']),
});

export const reportQuerySchema = z.object({
  range: z
    .enum(['today', '7d', '30d', '90d', 'year', 'custom'])
    .default('30d'),
  startDate: isoDateOrYmd.optional(),
  endDate: isoDateOrYmd.optional(),
  format: z.enum(['json', 'csv']).default('json'),
});
