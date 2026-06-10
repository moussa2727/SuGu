// ============================================================================
// validators/user.validator.ts — aligné sur les DTOs backend
// ============================================================================
// Sources de vérité :
//   CreateUserDto         : firstName*, lastName*, email*, phone*, password*, role?
//   AdminUpdateUserDto    : tous les champs de CreateUserDto optionnels
//   UpdateProfileDto      : firstName?, lastName?, phone?, password? (admin seulement)
//   UpdateUserDto         : firstName?, lastName?, email?, phone?, password? (users)
//   UpdateUserStatusDto   : isActive*, logoutUntil?, reason?
//   UpdateRoleDto         : role*, reason?
//   SuspendUserDto        : until* (ISO 8601), reason*
//   UserQueryDto          : page?, limit? (max 100), role?, isActive?, search?, sortBy?, sortOrder?
//   BulkUserOperationDto  : userIds* (uuid[]), reason?
// ============================================================================
import { z } from "zod";

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const phoneRegex = /^\+?[\d\s.\-()]{7,20}$/;

// ---------------------------------------------------------------------------
// POST /admin/users — reflète CreateUserDto
// firstName, lastName, email, phone, password REQUIS
// role optionnel (défaut CLIENT côté backend)
// ---------------------------------------------------------------------------
export const createUserSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(50, "Le prénom ne peut pas dépasser 50 caractères"),
  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(50, "Le nom ne peut pas dépasser 50 caractères"),
  email: z.string().email("Email invalide"),
  phone: z.string().regex(phoneRegex, "Format de téléphone invalide"),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      passwordRegex,
      "Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial",
    ),
  role: z.enum(["CLIENT", "MANAGER", "ADMIN"]).optional(),
});

// ---------------------------------------------------------------------------
// PATCH /admin/users/:id — reflète AdminUpdateUserDto (tous optionnels)
// ---------------------------------------------------------------------------
export const updateUserSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(50, "Le prénom ne peut pas dépasser 50 caractères")
    .optional(),
  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(50, "Le nom ne peut pas dépasser 50 caractères")
    .optional(),
  email: z.string().email("Email invalide").optional(),
  phone: z
    .string()
    .regex(phoneRegex, "Format de téléphone invalide")
    .optional(),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      passwordRegex,
      "Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial",
    )
    .optional(),
  role: z.enum(["CLIENT", "MANAGER", "ADMIN"]).optional(),
});

// ---------------------------------------------------------------------------
// PATCH /admin/profile — reflète UpdateProfileDto
// firstName?, lastName?, phone?, password?
// Note: email NON inclus (l'admin ne peut pas changer son email via cette route)
// ---------------------------------------------------------------------------
export const updateProfileSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(50, "Le prénom ne peut pas dépasser 50 caractères")
    .optional(),
  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(50, "Le nom ne peut pas dépasser 50 caractères")
    .optional(),
  phone: z
    .string()
    .regex(phoneRegex, "Format de téléphone invalide")
    .optional(),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      passwordRegex,
      "Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial",
    )
    .optional(),
});

// ---------------------------------------------------------------------------
// PATCH /admin/users/:id/status — reflète UpdateUserStatusDto
// ---------------------------------------------------------------------------
export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  /** ISO 8601 datetime string */
  logoutUntil: z.string().datetime().optional(),
  reason: z.string().optional(),
});

// ---------------------------------------------------------------------------
// PATCH /admin/users/:id/role — reflète UpdateRoleDto
// reason requis côté backend si rétrogradation MANAGER → CLIENT
// ---------------------------------------------------------------------------
export const updateRoleSchema = z.object({
  role: z.enum(["CLIENT", "MANAGER", "ADMIN"]),
  reason: z.string().optional(),
});

// ---------------------------------------------------------------------------
// POST /admin/users/:id/suspend — reflète SuspendUserDto
// until et reason REQUIS (BadRequestException si until absent)
// ---------------------------------------------------------------------------
export const suspendUserSchema = z.object({
  /** ISO 8601 datetime string */
  until: z.string().datetime("Format de date invalide"),
  reason: z.string().min(1, "La raison est requise"),
});

// ---------------------------------------------------------------------------
// GET /admin/users — reflète UserQueryDto
// ---------------------------------------------------------------------------
export const userQueryParamsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  role: z.enum(["CLIENT", "MANAGER", "ADMIN"]).optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().optional(),
  sortBy: z
    .enum([
      "createdAt",
      "email",
      "firstName",
      "lastName",
      "loginCount",
      "updatedAt",
    ])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

// ---------------------------------------------------------------------------
// POST /admin/users/bulk/activate|deactivate — reflète BulkUserOperationDto
// ---------------------------------------------------------------------------
export const bulkUserOperationSchema = z.object({
  userIds: z
    .array(z.string().uuid("ID utilisateur invalide"))
    .min(1, "Au moins un ID est requis"),
  reason: z.string().optional(),
});

// ---------------------------------------------------------------------------
// Types inférés
// ---------------------------------------------------------------------------
export type CreateUserFormData = z.infer<typeof createUserSchema>;
export type UpdateUserFormData = z.infer<typeof updateUserSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type UpdateUserStatusFormData = z.infer<typeof updateUserStatusSchema>;
export type UpdateRoleFormData = z.infer<typeof updateRoleSchema>;
export type SuspendUserFormData = z.infer<typeof suspendUserSchema>;
export type UserQueryParamsData = z.infer<typeof userQueryParamsSchema>;
export type BulkUserOperationFormData = z.infer<typeof bulkUserOperationSchema>;
