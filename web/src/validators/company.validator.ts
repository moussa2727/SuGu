  
// ============================================================================
// ZOD VALIDATORS - COMPANY
// ============================================================================
// validators/company.validator.ts

import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const urlRegex = /^https?:\/\/[^\s]+$/;

export const createCompanySchema = z.object({
  companyName: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères'),
  companySlug: z.string()
    .regex(slugRegex, 'Le slug doit être en kebab-case (ex: ma-societe)')
    .optional(),
  logoUrl: z.string().regex(urlRegex, 'URL invalide').optional(),
  description: z.string().max(2000, 'La description ne peut pas dépasser 2000 caractères').optional(),
  address: z.string().max(500, 'L\'adresse ne peut pas dépasser 500 caractères').optional(),
  city: z.string().max(100, 'La ville ne peut pas dépasser 100 caractères').optional(),
  country: z.string().length(2, 'Le code pays doit comporter 2 caractères').default('MA').optional(),
  website: z.string().regex(urlRegex, 'URL invalide').optional(),
  siret: z.string().max(20, 'Le SIRET ne peut pas dépasser 20 caractères').optional(),
  commissionRate: z.number()
    .min(2.5, 'Le taux de commission minimum est de 2.5%')
    .max(100, 'Le taux de commission maximum est de 100%'),
});

export const updateCompanySchema = z.object({
  companyName: z.string().min(2).max(100).optional(),
  companySlug: z.string().regex(slugRegex).optional(),
  logoUrl: z.string().regex(urlRegex).optional(),
  description: z.string().max(2000).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  country: z.string().length(2).optional(),
  website: z.string().regex(urlRegex).optional(),
  siret: z.string().max(20).optional(),
  commissionRate: z.number().min(2.5).max(100).optional(),
});

export const updateCompanyStatusSchema = z.object({
  isVerified: z.boolean().optional(),
  reason: z.string().optional(),
});

export const companyQueryParamsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  search: z.string().optional(),
  city: z.string().optional(),
  isVerified: z.coerce.boolean().optional(),
  includeInactive: z.coerce.boolean().optional().default(false),
});

export type CreateCompanyFormData = z.infer<typeof createCompanySchema>;
export type UpdateCompanyFormData = z.infer<typeof updateCompanySchema>;
export type UpdateCompanyStatusFormData = z.infer<typeof updateCompanyStatusSchema>;
export type CompanyQueryParamsData = z.infer<typeof companyQueryParamsSchema>;