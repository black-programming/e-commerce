import { z } from 'zod';

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid ID'),
});

export const wishlistItemParamSchema = z.object({
  itemId: z.string().uuid('Invalid wishlist item ID'),
});

export const addWishlistItemSchema = z.object({
  productId: z.string().uuid('Valid product ID is required'),
});

export const productIdParamSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
});

export const reviewIdParamSchema = z.object({
  reviewId: z.string().uuid('Invalid review ID'),
});

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(150).optional(),
  comment: z.string().trim().min(3, 'Review comment must be at least 3 characters').max(2000),
});

export const updateReviewSchema = createReviewSchema.partial();

export const listReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  sort: z.enum(['newest', 'oldest', 'highest', 'lowest']).default('newest'),
  status: z.enum(['APPROVED', 'PENDING', 'HIDDEN']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateReviewStatusSchema = z.object({
  status: z.enum(['APPROVED', 'PENDING', 'HIDDEN']),
});

export const notificationIdParamSchema = z.object({
  notificationId: z.string().uuid('Invalid notification ID'),
});

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
  unreadOnly: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
});

export const recommendationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(8),
  excludeId: z.string().uuid().optional(),
});
