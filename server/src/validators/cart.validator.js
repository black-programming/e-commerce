import { z } from 'zod';

export const cartItemIdParamSchema = z.object({
  itemId: z.string().uuid('Invalid cart item ID format'),
});

export const addCartItemSchema = z
  .object({
    productId: z.string().uuid('Valid productId is required'),
    quantity: z.coerce
      .number()
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(99, 'Maximum 99 units per request')
      .default(1),
  })
  .strict();

export const updateCartItemSchema = z
  .object({
    quantity: z.coerce
      .number()
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(99, 'Maximum 99 units per item'),
  })
  .strict();

export const mergeGuestCartSchema = z
  .object({
    items: z
      .array(
        z.object({
          productId: z.string().uuid('Valid productId is required'),
          quantity: z.coerce.number().int().min(1).max(99),
        })
      )
      .max(50, 'Cannot merge more than 50 items at once'),
  })
  .strict();
