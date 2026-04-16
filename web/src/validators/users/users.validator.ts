import { z } from "zod";
import { UserRole } from "@/src/types/auth.types";

// Regex identiques au backend
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const PHONE_REGEX = /^\+?[\d\s.\-()]{7,20}$/;

/**
 * Schéma de validation pour la création d'utilisateur
 * Basé sur le CreateUserDto du backend - CORRESPONDANCE STRICTE
 */
export const createUserSchema = z.object({
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),

  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),

  email: z.string().email("Email invalide").min(1, "L'email est requis"),

  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      PASSWORD_REGEX,
      "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
    ),

  phone: z
    .string()
    .regex(
      PHONE_REGEX,
      "Format de téléphone invalide. Exemples valides : +33612345678, 0612345678, +1-800-555-0199",
    )
    .min(7, "Le téléphone doit contenir au moins 7 caractères")
    .max(20, "Le téléphone ne peut pas dépasser 20 caractères"),
});

/**
 * Schéma de validation pour la mise à jour d'utilisateur (USER)
 * Basé sur le UpdateUserDto du backend - CORRESPONDANCE STRICTE
 */
export const updateUserSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .optional(),

  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .optional(),

  email: z.string().email("Email invalide").optional(),

  phone: z
    .string()
    .regex(
      PHONE_REGEX,
      "Format de téléphone invalide. Exemples valides : +33612345678, 0612345678, +1-800-555-0199",
    )
    .min(7, "Le téléphone doit contenir au moins 7 caractères")
    .max(20, "Le téléphone ne peut pas dépasser 20 caractères")
    .optional(),

  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      PASSWORD_REGEX,
      "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
    )
    .optional(),
});

/**
 * Schéma de validation pour la mise à jour de profil (ADMIN)
 * Basé sur le UpdateProfileDto du backend - CORRESPONDANCE STRICTE
 */
export const updateProfileSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .optional(),

  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .optional(),

  phone: z
    .string()
    .regex(
      PHONE_REGEX,
      "Format de téléphone invalide. Exemples valides : +33612345678, 0612345678, +1-800-555-0199",
    )
    .min(7, "Le téléphone doit contenir au moins 7 caractères")
    .max(20, "Le téléphone ne peut pas dépasser 20 caractères")
    .optional(),

  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      PASSWORD_REGEX,
      "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
    )
    .optional(),
});

/**
 * Schéma de validation pour les requêtes utilisateur
 * Basé sur le UserQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const userQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).default(10),
  sortBy: z.string().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

/**
 * Schéma pour la mise à jour du statut utilisateur
 * Basé sur le UpdateUserStatusDto du backend - CORRESPONDANCE STRICTE
 */
export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  logoutUntil: z.string().datetime("Date invalide").optional(),
  reason: z.string().optional(),
});

/**
 * Schéma pour la mise à jour d'utilisateur par l'admin
 * Basé sur le AdminUpdateUserDto du backend - CORRESPONDANCE STRICTE
 */
export const adminUpdateUserSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .optional(),

  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .optional(),

  email: z.string().email("Email invalide").optional(),

  phone: z
    .string()
    .regex(
      PHONE_REGEX,
      "Format de téléphone invalide. Exemples valides : +33612345678, 0612345678, +1-800-555-0199",
    )
    .optional(),

  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      PASSWORD_REGEX,
      "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
    )
    .optional(),
});

/**
 * Types inférés des schémas
 */
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UserQueryInput = z.infer<typeof userQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
