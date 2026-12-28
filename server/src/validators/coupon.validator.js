import { z } from 'zod';

export const validateCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, 'Enter a valid coupon code')
      .max(50)
      .transform((v) => v.toUpperCase()),
  })
  .strict();

export const couponIdParamSchema = z.object({
  id: z.string().uuid('Invalid coupon ID'),
});

export const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Code must be at least 2 characters')
    .max(50)
    .transform((v) => v.toUpperCase()),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.coerce.number().positive('Discount value must be positive'),
  minOrderAmount: z.coerce.number().min(0).default(0),
  maxDiscountAmount: z.coerce.number().positive().nullable().optional(),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  startsAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  expiresAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  isActive: z.boolean().default(true),
});

export const updateCouponSchema = createCouponSchema.partial();
