import { z } from 'zod';

export const validateCheckoutSchema = z
  .object({
    addressId: z.string().uuid('Please select a valid delivery address'),
    shippingMethod: z
      .enum(['STANDARD', 'EXPRESS'])
      .default('STANDARD'),
    couponCode: z.string().trim().max(50).nullable().optional(),
  })
  .strict();
