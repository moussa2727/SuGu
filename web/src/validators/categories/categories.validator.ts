import { z } from 'zod';

// Regex pour le slug (lettres minuscules, chiffres, tirets)
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Schéma de validation pour la création de catégories
 * Basé sur CreateCategoryDto du backend - CORRESPONDANCE STRICTE
 */
export const createCategorySchema = z.object({
  name: z
    .string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères'),

  slug: z
    .string()
    .regex(
      SLUG_REGEX,
      'Le slug doit contenir uniquement des lettres minuscules, chiffres et tirets'
    )
    .max(120, 'Le slug ne peut pas dépasser 120 caractères')
    .optional(),

  description: z
    .string()
    .max(1000, 'La description ne peut pas dépasser 1000 caractères')
    .optional(),

  imageUrl: z.string().url("URL invalide pour l'image").optional(),

  parentId: z.string().uuid('ID de catégorie parente invalide').optional(),
});

/**
 * Schéma de validation pour la mise à jour de catégories
 * Basé sur UpdateCategoryDto du backend - CORRESPONDANCE STRICTE
 */
export const updateCategorySchema = z.object({
  name: z
    .string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères')
    .optional(),

  slug: z
    .string()
    .regex(
      SLUG_REGEX,
      'Le slug doit contenir uniquement des lettres minuscules, chiffres et tirets'
    )
    .max(120, 'Le slug ne peut pas dépasser 120 caractères')
    .optional(),

  description: z
    .string()
    .max(1000, 'La description ne peut pas dépasser 1000 caractères')
    .optional(),

  imageUrl: z.string().url("URL invalide pour l'image").optional(),

  parentId: z
    .string()
    .uuid('ID de catégorie parente invalide')
    .nullable()
    .optional(),
});

/**
 * Schéma de validation pour les requêtes de catégories
 */
export const categoryQuerySchema = z.object({
  page: z
    .number()
    .int()
    .min(1, 'La page doit être au minimum 1')
    .default(1)
    .optional(),

  limit: z
    .number()
    .int()
    .min(1, 'La limite doit être au minimum 1')
    .max(100, 'La limite ne peut pas dépasser 100')
    .default(10)
    .optional(),

  search: z
    .string()
    .max(100, 'La recherche ne peut pas dépasser 100 caractères')
    .optional(),

  isActive: z.boolean().optional(),

  parentId: z
    .string()
    .uuid('ID de catégorie parente invalide')
    .nullable()
    .optional(),
});

/**
 * Types inférés des schémas
 */
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryQueryInput = z.infer<typeof categoryQuerySchema>;
