import { z } from "zod";

// Regex identiques au backend
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const PHONE_REGEX = /^\+?[\d\s.\-()]{7,20}$/;

/**
 * Schéma de validation pour la création d'utilisateur par un admin
 * Basé sur le CreateUserDto du backend - CORRESPONDANCE STRICTE
 */
export const adminCreateUserSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(50, "Le prénom ne peut pas dépasser 50 caractères"),

  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(50, "Le nom ne peut pas dépasser 50 caractères"),

  email: z.string().email("Email invalide"),

  phone: z
    .string()
    .regex(
      PHONE_REGEX,
      "Format de téléphone invalide. Exemples valides : +33612345678, 0612345678, +1-800-555-0199",
    )
    .min(7, "Le téléphone doit contenir au moins 7 caractères")
    .max(20, "Le téléphone ne peut pas dépasser 20 caractères"),

  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      PASSWORD_REGEX,
      "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
    ),

  // Champs optionnels pour l'admin (frontend uniquement)
  isActive: z.boolean().default(true),
  sendWelcomeEmail: z.boolean().default(true),
});

/**
 * Type inféré du schéma de création admin
 */
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;

/**
 * Schéma pour la mise à jour du statut d'un utilisateur par un admin
 * Basé sur le UpdateUserStatusDto du backend - CORRESPONDANCE STRICTE
 */
export const adminUpdateUserStatusSchema = z.object({
  isActive: z.boolean(),
  logoutUntil: z.string().datetime("Date invalide").optional(),
  reason: z
    .string()
    .min(1, "La raison doit être une chaîne de caractères")
    .optional(),
});

/**
 * Type inféré du schéma de mise à jour de statut
 */
export type AdminUpdateUserStatusInput = z.infer<
  typeof adminUpdateUserStatusSchema
>;

/**
 * Schéma pour la recherche et filtrage des utilisateurs (admin)
 * Basé sur le UserQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const adminUserQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  search: z.string().optional(),
  role: z.enum(["CLIENT", "ADMIN", "MANAGER"]).optional(),
  isActive: z.coerce.boolean().optional(),
  sortBy: z.string().default("createdAt").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc").optional(),
});

/**
 * Type inféré du schéma de requête admin
 */
export type AdminUserQueryInput = z.infer<typeof adminUserQuerySchema>;
