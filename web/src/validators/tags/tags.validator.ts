import { z } from 'zod';

// Regex pour le slug (lettres minuscules, chiffres, tirets)
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Schéma de validation pour la création de tags
 * Basé sur CreateTagDto du backend - CORRESPONDANCE STRICTE
 */
export const createTagSchema = z.object({
  name: z
    .string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères'),

  slug: z
    .string()
    .regex(
      SLUG_REGEX,
      'Le slug doit contenir uniquement des lettres minuscules, chiffres et tirets'
    )
    .max(60, 'Le slug ne peut pas dépasser 60 caractères')
    .optional(),
});

/**
 * Schéma de validation pour la mise à jour de tags
 * Basé sur UpdateTagDto du backend - CORRESPONDANCE STRICTE
 */
export const updateTagSchema = z.object({
  name: z
    .string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères')
    .optional(),

  slug: z
    .string()
    .regex(
      SLUG_REGEX,
      'Le slug doit contenir uniquement des lettres minuscules, chiffres et tirets'
    )
    .max(60, 'Le slug ne peut pas dépasser 60 caractères')
    .optional(),
});

/**
 * Schéma de validation pour les requêtes de tags
 */
export const tagQuerySchema = z.object({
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
});

/**
 * Types inférés des schémas
 */
export type CreateTagInput = z.infer<typeof createTagSchema>;
export type UpdateTagInput = z.infer<typeof updateTagSchema>;
export type TagQueryInput = z.infer<typeof tagQuerySchema>;
