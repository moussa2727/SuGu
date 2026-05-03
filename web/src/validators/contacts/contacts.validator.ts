import { z } from 'zod';

/**
 * Schéma de validation pour la création de contacts
 * Basé sur le CreateContactDto du backend - CORRESPONDANCE STRICTE
 */
export const createContactSchema = z.object({
  firstName: z.string().optional(),

  lastName: z.string().optional(),

  email: z.string().email('Email invalide'),

  message: z
    .string()
    .min(10, 'Le message doit contenir au moins 10 caractères')
    .max(2000, 'Le message ne peut pas dépasser 2000 caractères'),
});

/**
 * Type inféré du schéma de création de contact
 */
export type CreateContactInput = z.infer<typeof createContactSchema>;

/**
 * Schéma pour la réponse à un contact
 * Basé sur le RespondContactDto du backend - CORRESPONDANCE STRICTE
 */
export const respondContactSchema = z.object({
  response: z
    .string()
    .min(10, 'La réponse doit contenir au moins 10 caractères')
    .max(2000, 'La réponse ne peut pas dépasser 2000 caractères'),

  markAsRead: z.boolean().default(true).optional(),
});

/**
 * Type inféré du schéma de réponse à contact
 */
export type RespondContactInput = z.infer<typeof respondContactSchema>;

/**
 * Schéma pour la recherche et filtrage de contacts
 * Basé sur le ContactQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const contactQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  isRead: z.coerce.boolean().optional(),
  email: z.string().email().optional(),
  search: z.string().optional(),
  startDate: z.string().datetime('Date invalide').optional(),
  endDate: z.string().datetime('Date invalide').optional(),
  sortBy: z.string().default('createdAt').optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc').optional(),
  showDeleted: z.coerce.boolean().default(false).optional(),
  isReplied: z.coerce.boolean().optional(),
});

/**
 * Type inféré du schéma de requête de contact
 */
export type ContactQueryInput = z.infer<typeof contactQuerySchema>;

// ============================================================================
// Validators utilitaires
// ============================================================================

/**
 * Schéma pour marquer un contact comme lu/non lu
 * Basé sur MarkAsReadDto du backend
 */
export const markAsReadContactSchema = z.object({
  isRead: z.boolean(),
});

/**
 * Type inféré du schéma de marquage comme lu
 */
export type MarkAsReadContactInput = z.infer<typeof markAsReadContactSchema>;

/**
 * Schéma pour l'ID d'un contact
 */
export const contactIdSchema = z.string().uuid('ID de contact invalide');

/**
 * Schéma pour la réponse à un contact (utilitaire)
 */
export const contactResponseSchema = z.object({
  response: z
    .string()
    .min(10, 'La réponse doit contenir au moins 10 caractères')
    .max(2000, 'La réponse ne peut pas dépasser 2000 caractères'),
  markAsRead: z.boolean().default(true).optional(),
});
