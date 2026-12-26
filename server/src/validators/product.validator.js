import { z } from 'zod';
import { PAGINATION } from '../constants/index.js';

export const productIdParamSchema = z.object({
  id: z.string().uuid('Invalid product ID format'),
});

export const productImageParamsSchema = z.object({
  id: z.string().uuid('Invalid product ID format'),
  imageId: z.string().uuid('Invalid image ID format'),
});

export const productVariantParamsSchema = z.object({
  id: z.string().uuid('Invalid product ID format'),
  variantId: z.string().uuid('Invalid variant ID format'),
});

export const listProductsQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional(),
    search: z.string().trim().max(120).optional(),
    category: z.string().trim().max(120).optional(),
    brand: z.string().trim().max(200).optional(),
    minPrice: z.coerce.number().min(0, 'minPrice must be >= 0').optional(),
    maxPrice: z.coerce.number().min(0, 'maxPrice must be >= 0').optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    inStock: z.enum(['true', 'false']).optional(),
    featured: z.enum(['true', 'false']).optional(),
    status: z.enum(['all', 'active', 'inactive']).optional(),
    stockStatus: z.enum(['all', 'in_stock', 'low_stock', 'out_of_stock']).optional(),
    sort: z
      .enum([
        'relevance',
        'newest',
        'oldest',
        'price_asc',
        'price_desc',
        'name_asc',
        'name_desc',
        'rating',
      ])
      .default('newest'),
    page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(PAGINATION.MAX_LIMIT)
      .default(PAGINATION.DEFAULT_LIMIT),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: 'minPrice cannot exceed maxPrice', path: ['minPrice'] }
  );

export const searchProductsQuerySchema = z.object({
  q: z.string().trim().min(1, 'Search query (q) is required').max(120),
  page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION.MAX_LIMIT)
    .default(PAGINATION.DEFAULT_LIMIT),
});

export const variantInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Variant name is required').max(120),
    sku: z.string().trim().min(2, 'Variant SKU is required').max(80),
    options: z.record(z.any()).nullable().optional(),
    price: z.coerce.number().positive('Variant price must be greater than 0'),
    stockQuantity: z.coerce.number().int().min(0).default(0),
    isAvailable: z.boolean().optional(),
    imageUrl: z.string().trim().url().nullable().optional(),
  })
  .strict();

export const updateVariantSchema = variantInputSchema.partial();

export const createProductSchema = z
  .object({
    title: z.string().trim().min(2, 'Product title must be at least 2 characters').max(200),
    slug: z.string().trim().min(2).max(220).optional(),
    sku: z.string().trim().min(2, 'SKU is required').max(80),
    shortDescription: z.string().trim().max(300).nullable().optional(),
    description: z.string().trim().min(10, 'Description must be at least 10 characters'),
    categoryId: z.string().uuid('Valid categoryId is required'),
    price: z.coerce.number().positive('Price must be greater than 0'),
    compareAtPrice: z.coerce.number().positive().nullable().optional(),
    costPrice: z.coerce.number().min(0).nullable().optional(),
    taxRate: z.coerce.number().min(0).max(100).optional(),
    brand: z.string().trim().max(100).nullable().optional(),
    weight: z.string().trim().max(60).nullable().optional(),
    dimensions: z.string().trim().max(100).nullable().optional(),
    material: z.string().trim().max(100).nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
    attributes: z.record(z.any()).nullable().optional(),
    stockQuantity: z.coerce.number().int().min(0, 'Stock quantity cannot be negative').default(0),
    lowStockThreshold: z.coerce.number().int().min(0).default(5),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
    variants: z.array(variantInputSchema).max(50).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.compareAtPrice === undefined ||
      data.compareAtPrice === null ||
      data.compareAtPrice >= data.price,
    {
      message: 'compareAtPrice must be greater than or equal to price',
      path: ['compareAtPrice'],
    }
  );

export const updateProductSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    slug: z.string().trim().min(2).max(220).optional(),
    sku: z.string().trim().min(2).max(80).optional(),
    shortDescription: z.string().trim().max(300).nullable().optional(),
    description: z.string().trim().min(10).optional(),
    categoryId: z.string().uuid('Valid categoryId is required').optional(),
    price: z.coerce.number().positive('Price must be greater than 0').optional(),
    compareAtPrice: z.coerce.number().positive().nullable().optional(),
    costPrice: z.coerce.number().min(0).nullable().optional(),
    taxRate: z.coerce.number().min(0).max(100).optional(),
    brand: z.string().trim().max(100).nullable().optional(),
    weight: z.string().trim().max(60).nullable().optional(),
    dimensions: z.string().trim().max(100).nullable().optional(),
    material: z.string().trim().max(100).nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
    attributes: z.record(z.any()).nullable().optional(),
    stockQuantity: z.coerce.number().int().min(0).optional(),
    lowStockThreshold: z.coerce.number().int().min(0).optional(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const updateProductStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const reorderImagesSchema = z
  .object({
    imageIds: z.array(z.string().uuid()).min(1, 'imageIds array is required'),
    primaryImageId: z.string().uuid().optional(),
  })
  .strict();

export const inventoryListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  stockStatus: z.enum(['all', 'in_stock', 'low_stock', 'out_of_stock']).default('all'),
  page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION.MAX_LIMIT)
    .default(PAGINATION.DEFAULT_LIMIT),
});

export const adjustInventorySchema = z
  .object({
    stockQuantity: z.coerce.number().int().min(0, 'Stock quantity cannot be negative').optional(),
    adjustment: z.coerce.number().int().optional(),
    lowStockThreshold: z.coerce.number().int().min(0).optional(),
    type: z.enum(['RESTOCK', 'ADJUSTMENT', 'CORRECTION']).default('ADJUSTMENT'),
    reason: z.string().trim().max(255).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.stockQuantity !== undefined ||
      data.adjustment !== undefined ||
      data.lowStockThreshold !== undefined,
    { message: 'Provide stockQuantity, adjustment, or lowStockThreshold' }
  );
