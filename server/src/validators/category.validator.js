import { z } from 'zod';

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid category ID format'),
});

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(100),
    slug: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: z.string().trim().url('Image URL must be valid').nullable().optional(),
    parentId: z.string().uuid('Invalid parent category ID').nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(100).optional(),
    slug: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: z.string().trim().url('Image URL must be valid').nullable().optional(),
    parentId: z.string().uuid('Invalid parent category ID').nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();
