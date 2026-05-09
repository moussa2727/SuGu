// ============================================================================
// ZOD VALIDATORS - REVIEWS
// ============================================================================
// validators/review.validator.ts

import { z } from 'zod';

export const createReviewSchema = z.object({
  productId: z.string().uuid('ID de produit invalide'),
  rating: z.number()
    .int('La note doit être un nombre entier')
    .min(1, 'La note minimum est 1')
    .max(5, 'La note maximum est 5'),
  title: z.string()
    .min(3, 'Le titre doit contenir au moins 3 caractères')
    .max(150, 'Le titre ne peut pas dépasser 150 caractères')
    .optional(),
  comment: z.string().optional(),
});

export const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().min(3).max(150).optional(),
  comment: z.string().optional(),
});

export const moderateReviewSchema = z.object({
  isVisible: z.boolean().optional(),
  isVerified: z.boolean().optional(),
});

export const reviewQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  productId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  minRating: z.coerce.number().int().min(1).max(5).optional(),
  maxRating: z.coerce.number().int().min(1).max(5).optional(),
  isVerified: z.coerce.boolean().optional(),
  isVisible: z.coerce.boolean().optional(),
  sortBy: z.enum(['createdAt', 'rating', 'likeCount']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type CreateReviewFormData = z.infer<typeof createReviewSchema>;
export type UpdateReviewFormData = z.infer<typeof updateReviewSchema>;
export type ModerateReviewFormData = z.infer<typeof moderateReviewSchema>;
export type ReviewQueryData = z.infer<typeof reviewQuerySchema>;