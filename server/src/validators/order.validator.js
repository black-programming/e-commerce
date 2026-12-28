import { z } from 'zod';
import { PAGINATION } from '../constants/index.js';
import { ORDER_STATUS_LIST } from '../constants/orderStatus.js';

export const orderIdParamSchema = z.object({
  id: z.string().uuid('Invalid order ID format'),
});

export const createOrderSchema = z
  .object({
    addressId: z.string().uuid('Valid delivery address is required'),
    shippingMethod: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
    couponCode: z.string().trim().max(50).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    idempotencyKey: z.string().trim().min(8).max(100).optional(),
  })
  .strict();

export const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUS_LIST).optional(),
  search: z.string().trim().max(100).optional(),
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION.MAX_LIMIT)
    .default(10),
});

export const cancelOrderSchema = z
  .object({
    reason: z.string().trim().max(255).optional(),
  })
  .strict();

export const returnOrderSchema = z
  .object({
    reason: z.string().trim().min(5, 'Please provide a brief return reason').max(255),
  })
  .strict();

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUS_LIST),
    note: z.string().trim().max(255).optional(),
  })
  .strict();
