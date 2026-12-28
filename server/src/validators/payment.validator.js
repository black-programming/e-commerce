import { z } from 'zod';
import { PAYMENT_STATUS_LIST } from '../constants/paymentStatus.js';

export const paymentIdParamSchema = z.object({
  id: z.string().uuid('Invalid payment ID'),
});

export const createPaymentOrderSchema = z.object({
  orderId: z.string().uuid('Valid order ID is required'),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1, 'razorpay_order_id is required').max(100),
  razorpay_payment_id: z.string().trim().min(1, 'razorpay_payment_id is required').max(100),
  razorpay_signature: z.string().trim().min(1, 'razorpay_signature is required').max(255),
});

export const recordPaymentFailureSchema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(100),
  razorpay_payment_id: z.string().trim().max(100).optional(),
  reason: z.string().trim().max(500).optional(),
  status: z.enum(['FAILED', 'CANCELLED']).optional(),
});

export const listPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(PAYMENT_STATUS_LIST).optional(),
  search: z.string().trim().max(100).optional(),
  startDate: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  endDate: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
});

export const initiateRefundSchema = z.object({
  amount: z.coerce.number().positive('Refund amount must be positive').optional(),
  reason: z.string().trim().min(3, 'Please provide a brief reason').max(255).optional(),
});
