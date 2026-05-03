import { AlertFrequency } from '@/src/types/company.types';
import { z } from 'zod';

// Regex pour le slug (kebab-case)
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// ============================================================================
// Create Company Schema
// ============================================================================

/**
 * Schéma de validation pour la création d'entreprises
 * Basé sur CreateCompanyDto du backend - CORRESPONDANCE STRICTE
 */
export const createCompanySchema = z.object({
  companyName: z
    .string()
    .min(2, 'Le nom de la société doit contenir au moins 2 caractères')
    .max(100, 'Le nom de la société ne peut pas dépasser 100 caractères'),

  companySlug: z
    .string()
    .regex(SLUG_REGEX, 'Le slug doit être en kebab-case (ex: ma-societe)')
    .optional(),

  logoUrl: z.string().url('URL du logo invalide').optional(),

  description: z
    .string()
    .max(1000, 'La description ne peut pas dépasser 1000 caractères')
    .optional(),

  address: z
    .string()
    .max(255, "L'adresse ne peut pas dépasser 255 caractères")
    .optional(),

  city: z
    .string()
    .max(100, 'La ville ne peut pas dépasser 100 caractères')
    .optional(),

  country: z
    .string()
    .max(5, 'Le code pays ne peut pas dépasser 5 caractères')
    .optional(),

  website: z.string().url('URL du site web invalide').optional(),

  siret: z
    .string()
    .max(20, 'Le SIRET ne peut pas dépasser 20 caractères')
    .optional(),
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

// ============================================================================
// Update Company Schema
// ============================================================================

/**
 * Schéma de validation pour la mise à jour d'entreprises
 * Basé sur UpdateCompanyDto du backend - CORRESPONDANCE STRICTE
 */
export const updateCompanySchema = z.object({
  companyName: z
    .string()
    .min(2, 'Le nom de la société doit contenir au moins 2 caractères')
    .max(100, 'Le nom de la société ne peut pas dépasser 100 caractères')
    .optional(),

  companySlug: z
    .string()
    .regex(SLUG_REGEX, 'Le slug doit être en kebab-case (ex: ma-societe)')
    .optional(),

  logoUrl: z.string().url('URL du logo invalide').optional(),

  description: z
    .string()
    .max(1000, 'La description ne peut pas dépasser 1000 caractères')
    .optional(),

  address: z
    .string()
    .max(255, "L'adresse ne peut pas dépasser 255 caractères")
    .optional(),

  city: z
    .string()
    .max(100, 'La ville ne peut pas dépasser 100 caractères')
    .optional(),

  country: z
    .string()
    .max(5, 'Le code pays ne peut pas dépasser 5 caractères')
    .optional(),

  website: z.string().url('URL du site web invalide').optional(),

  siret: z
    .string()
    .max(20, 'Le SIRET ne peut pas dépasser 20 caractères')
    .optional(),
});

export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;

// ============================================================================
// Company Query Schema
// ============================================================================

/**
 * Schéma de validation pour les requêtes d'entreprises
 * Basé sur le CompanyQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const companyQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  search: z.string().optional(),
  city: z.string().optional(),
  isVerified: z.coerce.boolean().optional(),
});

export type CompanyQueryInput = z.infer<typeof companyQuerySchema>;

// ============================================================================
// Update Company Status Schema
// ============================================================================

/**
 * Schéma pour la mise à jour du statut de l'entreprise
 * Basé sur le UpdateCompanyStatusDto du backend - CORRESPONDANCE STRICTE
 */
export const updateCompanyStatusSchema = z.object({
  isVerified: z.boolean().optional(),
});

export type UpdateCompanyStatusInput = z.infer<
  typeof updateCompanyStatusSchema
>;

// ============================================================================
// Stock Alert Config Validators
// ============================================================================

/**
 * Schéma pour la mise à jour de la configuration des alertes de stock
 */
export const updateStockAlertConfigSchema = z.object({
  defaultThreshold: z
    .number()
    .min(1, 'Le seuil doit être au moins 1')
    .max(1000, 'Le seuil ne peut pas dépasser 1000')
    .optional(),

  enableAlerts: z.boolean().optional(),

  alertFrequency: z.nativeEnum(AlertFrequency).optional(),

  notifyEmails: z
    .array(z.string().email('Email invalide'))
    .min(1, 'Au moins un email est requis')
    .max(10, 'Maximum 10 emails autorisés')
    .optional(),
});

export type UpdateStockAlertConfigInput = z.infer<
  typeof updateStockAlertConfigSchema
>;
