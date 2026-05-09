  
// ============================================================================
// VALIDATEURS UTILISATEURS (ADMIN)
// ============================================================================
// validators/user.validator.ts

import { z } from 'zod';

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const phoneRegex = /^\+?[\d\s.\-()]{7,20}$/;

export const createUserSchema = z.object({
  firstName: z.string()
    .min(2, 'Le prénom doit contenir au moins 2 caractères')
    .max(50, 'Le prénom ne peut pas dépasser 50 caractères'),
  lastName: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères'),
  email: z.string().email('Email invalide'),
  phone: z.string().regex(phoneRegex, 'Format de téléphone invalide'),
  password: z.string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .regex(passwordRegex, 'Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial'),
  role: z.enum(['CLIENT', 'MANAGER', 'ADMIN']).optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string()
    .min(2, 'Le prénom doit contenir au moins 2 caractères')
    .max(50, 'Le prénom ne peut pas dépasser 50 caractères')
    .optional(),
  lastName: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères')
    .optional(),
  email: z.string().email('Email invalide').optional(),
  phone: z.string().regex(phoneRegex, 'Format de téléphone invalide').optional(),
  password: z.string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .regex(passwordRegex, 'Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial')
    .optional(),
  role: z.enum(['CLIENT', 'MANAGER', 'ADMIN']).optional(),
});

export const updateProfileSchema = z.object({
  firstName: z.string()
    .min(2, 'Le prénom doit contenir au moins 2 caractères')
    .max(50, 'Le prénom ne peut pas dépasser 50 caractères')
    .optional(),
  lastName: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères')
    .optional(),
  phone: z.string().regex(phoneRegex, 'Format de téléphone invalide').optional(),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  logoutUntil: z.string().datetime().optional(),
  reason: z.string().optional(),
});

export const updateRoleSchema = z.object({
  role: z.enum(['CLIENT', 'MANAGER', 'ADMIN']),
  reason: z.string().optional(),
});

export const suspendUserSchema = z.object({
  until: z.string().datetime('Format de date invalide'),
  reason: z.string().min(1, 'La raison est requise'),
});

export const userQueryParamsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  role: z.enum(['CLIENT', 'MANAGER', 'ADMIN']).optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['createdAt', 'email', 'firstName', 'lastName', 'loginCount', 'updatedAt']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const bulkUserOperationSchema = z.object({
  userIds: z.array(z.string().uuid())
    .min(1, 'Au moins un ID est requis'),
  reason: z.string().optional(),
});

// Types
export type CreateUserFormData = z.infer<typeof createUserSchema>;
export type UpdateUserFormData = z.infer<typeof updateUserSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type UpdateUserStatusFormData = z.infer<typeof updateUserStatusSchema>;
export type UpdateRoleFormData = z.infer<typeof updateRoleSchema>;
export type SuspendUserFormData = z.infer<typeof suspendUserSchema>;
export type UserQueryParamsData = z.infer<typeof userQueryParamsSchema>;
export type BulkUserOperationData = z.infer<typeof bulkUserOperationSchema>;