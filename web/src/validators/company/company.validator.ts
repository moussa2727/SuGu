import { z } from "zod";
import { AlertFrequency } from "@/src/types/company.types";

/**
 * Schéma de validation pour la création d'entreprise
 * Basé sur le CreateCompanyDto du backend - CORRESPONDANCE STRICTE
 */
export const createCompanySchema = z.object({
  companyName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(100, "Le nom doit contenir entre 2 et 100 caractères"),

  companySlug: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Le slug doit être en kebab-case (ex: ma-societe)",
    )
    .optional(),

  logoUrl: z.string().url("Le logo doit être une URL valide").optional(),

  description: z.string().optional(),

  address: z.string().optional(),

  city: z
    .string()
    .max(100, "La ville ne peut pas dépasser 100 caractères")
    .optional(),

  country: z
    .string()
    .min(2, "Le pays doit contenir au moins 2 caractères")
    .max(5, "Le pays ne peut pas dépasser 5 caractères")
    .optional(),

  website: z.string().url("Le site web doit être une URL valide").optional(),

  siret: z
    .string()
    .max(20, "Le SIRET ne peut pas dépasser 20 caractères")
    .optional(),
});

/**
 * Type inféré du schéma de création d'entreprise
 */
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

/**
 * Schéma pour la mise à jour d'entreprise
 * Basé sur le UpdateCompanyDto du backend - CORRESPONDANCE STRICTE
 */
export const updateCompanySchema = z.object({
  companyName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(100, "Le nom doit contenir entre 2 et 100 caractères")
    .optional(),

  companySlug: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Le slug doit être en kebab-case (ex: ma-societe)",
    )
    .optional(),

  logoUrl: z.string().url("Le logo doit être une URL valide").optional(),

  description: z.string().optional(),

  address: z.string().optional(),

  city: z
    .string()
    .max(100, "La ville ne peut pas dépasser 100 caractères")
    .optional(),

  country: z
    .string()
    .min(2, "Le pays doit contenir au moins 2 caractères")
    .max(5, "Le pays ne peut pas dépasser 5 caractères")
    .optional(),

  website: z.string().url("Le site web doit être une URL valide").optional(),

  siret: z
    .string()
    .max(20, "Le SIRET ne peut pas dépasser 20 caractères")
    .optional(),
});

/**
 * Type inféré du schéma de mise à jour d'entreprise
 */
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;

/**
 * Schéma pour la recherche et filtrage d'entreprises
 * Basé sur le CompanyQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const companyQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  search: z.string().optional(),
  city: z.string().optional(),
  isVerified: z.coerce.boolean().optional(),
});

/**
 * Type inféré du schéma de requête d'entreprise
 */
export type CompanyQueryInput = z.infer<typeof companyQuerySchema>;

/**
 * Schéma pour la mise à jour du statut de l'entreprise
 * Basé sur le UpdateCompanyStatusDto du backend - CORRESPONDANCE STRICTE
 */
export const updateCompanyStatusSchema = z.object({
  isVerified: z.boolean().optional(),
});

/**
 * Type inféré du schéma de mise à jour de statut
 */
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
    .min(1, "Le seuil doit être au moins 1")
    .max(1000, "Le seuil ne peut pas dépasser 1000")
    .optional(),

  enableAlerts: z.boolean().optional(),

  alertFrequency: z.nativeEnum(AlertFrequency).optional(),

  notifyEmails: z
    .array(z.string().email("Email invalide"))
    .min(1, "Au moins un email est requis")
    .max(10, "Maximum 10 emails autorisés")
    .optional(),
});

/**
 * Type inféré du schéma de mise à jour de la configuration des alertes
 */
export type UpdateStockAlertConfigInput = z.infer<
  typeof updateStockAlertConfigSchema
>;
