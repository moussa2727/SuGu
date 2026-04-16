import { z } from "zod";

// Regex identiques au backend
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const PHONE_REGEX = /^\+?[\d\s.\-()]{7,20}$/;

/**
 * Schéma de validation pour l'inscription des utilisateurs
 * Basé sur le RegisterDto du backend - CORRESPONDANCE STRICTE
 */
export const registerSchema = z
  .object({
    // Informations de base - exactement comme dans le backend
    firstName: z
      .string()
      .min(2, "Le prénom doit contenir au moins 2 caractères"),

    lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),

    email: z.string().email("Email invalide").min(1, "L'email est requis"),

    phone: z
      .string()
      .regex(
        PHONE_REGEX,
        "Format de téléphone invalide. Exemples valides : +33612345678, 0612345678, +1-800-555-0199",
      )
      .min(7, "Le téléphone doit contenir au moins 7 caractères")
      .max(20, "Le téléphone ne peut pas dépasser 20 caractères"),

    // Mot de passe avec regex identique au backend
    password: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      .regex(
        PASSWORD_REGEX,
        "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
      ),

    // Confirmation du mot de passe (frontend uniquement)
    confirmPassword: z.string(),

    // Terms et conditions (frontend uniquement)
    acceptTerms: z
      .boolean()
      .refine(
        (val) => val === true,
        "Vous devez accepter les conditions générales",
      ),

    // Marketing (optionnel, frontend uniquement)
    acceptMarketing: z.boolean().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

/**
 * Type inféré du schéma d'inscription
 */
export type RegisterInput = z.infer<typeof registerSchema>;

/**
 * Schéma pour la mise à jour du profil (utilisateur connecté)
 * Basé sur le UpdateUserDto du backend - CORRESPONDANCE STRICTE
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
 * Type inféré du schéma de mise à jour
 */
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * Schéma pour le changement de mot de passe
 * Basé sur le ChangePasswordDto du backend - CORRESPONDANCE STRICTE
 */
export const changePasswordSchema = z
  .object({
    old_password: z.string().min(1, "L'ancien mot de passe est requis"),

    new_password: z
      .string()
      .min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères")
      .regex(
        PASSWORD_REGEX,
        "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
      ),

    confirmNewPassword: z.string(),
  })
  .refine((data) => data.new_password === data.confirmNewPassword, {
    message: "Les nouveaux mots de passe ne correspondent pas",
    path: ["confirmNewPassword"],
  });

/**
 * Type inféré du schéma de changement de mot de passe
 */
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
