import { z } from 'zod';

/**
 * Schéma de validation pour la création d'avis
 * Basé sur le CreateReviewDto du backend - CORRESPONDANCE STRICTE
 */
export const createReviewSchema = z.object({
  productId: z.string().uuid('ID de produit invalide'),

  rating: z
    .number()
    .min(1, 'La note doit être au moins 1')
    .max(5, 'La note ne peut pas dépasser 5')
    .int('La note doit être un entier'),

  title: z
    .string()
    .min(3, 'Le titre doit contenir au moins 3 caractères')
    .max(150, 'Le titre ne peut pas dépasser 150 caractères')
    .optional(),

  comment: z
    .string()
    .max(2000, 'Le commentaire ne peut pas dépasser 2000 caractères')
    .optional(),
});

/**
 * Type inféré du schéma de création d'avis
 */
export type CreateReviewInput = z.infer<typeof createReviewSchema>;

/**
 * Schéma pour la mise à jour d'avis
 * Basé sur le UpdateReviewDto du backend - CORRESPONDANCE STRICTE
 */
export const updateReviewSchema = z.object({
  rating: z
    .number()
    .min(1, 'La note doit être au moins 1')
    .max(5, 'La note ne peut pas dépasser 5')
    .int('La note doit être un entier')
    .optional(),

  title: z
    .string()
    .min(3, 'Le titre doit contenir au moins 3 caractères')
    .max(150, 'Le titre ne peut pas dépasser 150 caractères')
    .optional(),

  comment: z
    .string()
    .max(2000, 'Le commentaire ne peut pas dépasser 2000 caractères')
    .optional(),
});

/**
 * Type inféré du schéma de mise à jour d'avis
 */
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;

/**
 * Schéma pour la modération d'avis (admin)
 * Basé sur le ModerateReviewDto du backend - CORRESPONDANCE STRICTE
 */
export const moderateReviewSchema = z.object({
  isVisible: z.boolean().optional(),
  isVerified: z.boolean().optional(),
});

/**
 * Type inféré du schéma de modération
 */
export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;

/**
 * Schéma pour la recherche et filtrage d'avis
 * Basé sur le ReviewQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const reviewQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  productId: z.string().uuid('ID de produit invalide').optional(),
  userId: z.string().uuid("ID d'utilisateur invalide").optional(),
  minRating: z.coerce.number().min(1).max(5).optional(),
  isVerified: z.coerce.boolean().optional(),
  isVisible: z.coerce.boolean().optional(),
});

/**
 * Type inféré du schéma de requête d'avis
 */
export type ReviewQueryInput = z.infer<typeof reviewQuerySchema>;
