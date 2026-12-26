import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120).optional(),
    phone: z.string().trim().max(20).nullable().optional(),
    avatarUrl: z.string().trim().url('Avatar URL must be a valid URL').nullable().optional(),
  })
  .strict();
