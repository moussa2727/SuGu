import { z } from "zod";

// Regex identiques au backend
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const PHONE_REGEX = /^\+?[\d\s.\-()]{7,20}$/;

/**
 * Schéma de validation pour la mise à jour du profil utilisateur
 * Basé sur le UpdateProfileDto du backend - CORRESPONDANCE STRICTE
 */
export const updateProfileSchema = z.object({
  // Informations personnelles - exactement comme dans le backend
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
    .regex(
      PHONE_REGEX,
      "Format de téléphone invalide. Exemples valides : +33612345678, 0612345678, +1-800-555-0199",
    )
    .min(7, "Le téléphone doit contenir au moins 7 caractères")
    .max(20, "Le téléphone ne peut pas dépasser 20 caractères")
    .optional(),

  // Préférences de notification
  emailNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),

  // Informations de profil étendues
  bio: z
    .string()
    .max(500, "La biographie ne peut pas dépasser 500 caractères")
    .optional(),

  website: z.string().url("URL du site web invalide").optional(),

  location: z
    .string()
    .max(100, "La localisation ne peut pas dépasser 100 caractères")
    .optional(),

  // Réseaux sociaux
  socialLinks: z
    .object({
      linkedin: z.string().url("URL LinkedIn invalide").optional(),
      twitter: z.string().url("URL Twitter invalide").optional(),
      github: z.string().url("URL GitHub invalide").optional(),
      facebook: z.string().url("URL Facebook invalide").optional(),
      instagram: z.string().url("URL Instagram invalide").optional(),
    })
    .optional(),

  // Préférences de langue et fuseau horaire
  language: z.enum(["fr", "en", "es", "de", "it", "pt"]).optional(),

  timezone: z.string().min(1, "Le fuseau horaire est requis").optional(),
});

/**
 * Type inféré du schéma de mise à jour de profil
 */
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * Schéma pour la mise à jour de l'avatar
 */
export const updateAvatarSchema = z.object({
  avatar: z
    .any()
    .refine((file) => file && file.size > 0, "L'avatar est requis")
    .refine(
      (file) => file.size <= 5 * 1024 * 1024,
      "L'avatar ne peut pas dépasser 5MB",
    )
    .refine(
      (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
      "L'avatar doit être au format JPEG, PNG ou WebP",
    ),
});

/**
 * Type inféré du schéma de mise à jour d'avatar
 */
export type UpdateAvatarInput = z.infer<typeof updateAvatarSchema>;

/**
 * Schéma pour la mise à jour du mot de passe (profil)
 * Basé sur le ChangePasswordDto du backend - CORRESPONDANCE STRICTE
 */
export const updatePasswordSchema = z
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
 * Type inféré du schéma de mise à jour de mot de passe
 */
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;

/**
 * Schéma pour la désactivation du compte
 */
export const deactivateAccountSchema = z.object({
  password: z
    .string()
    .min(1, "Le mot de passe est requis pour désactiver le compte"),

  reason: z
    .string()
    .min(10, "La raison doit contenir au moins 10 caractères")
    .max(500, "La raison ne peut pas dépasser 500 caractères"),

  confirmDeactivation: z
    .boolean()
    .refine(
      (val) => val === true,
      "Vous devez confirmer la désactivation du compte",
    ),
});

/**
 * Type inféré du schéma de désactivation de compte
 */
export type DeactivateAccountInput = z.infer<typeof deactivateAccountSchema>;

/**
 * Schéma pour la suppression du compte
 */
export const deleteAccountSchema = z.object({
  password: z
    .string()
    .min(1, "Le mot de passe est requis pour supprimer le compte"),

  confirmationText: z.string().refine((val) => val === "SUPPRIMER MON COMPTE", {
    message: 'Vous devez taper "SUPPRIMER MON COMPTE" pour confirmer',
  }),

  deleteData: z.boolean().default(false),
});

/**
 * Type inféré du schéma de suppression de compte
 */
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

/**
 * Schéma pour les préférences de confidentialité
 */
export const privacySettingsSchema = z.object({
  profileVisibility: z.enum(["public", "friends", "private"]).default("public"),

  showEmail: z.boolean().default(false),
  showPhone: z.boolean().default(false),
  showLocation: z.boolean().default(true),
  allowMessages: z.boolean().default(true),
  allowFriendRequests: z.boolean().default(true),
  showOnlineStatus: z.boolean().default(true),
  shareActivity: z.boolean().default(false),
});

/**
 * Type inféré du schéma des préférences de confidentialité
 */
export type PrivacySettingsInput = z.infer<typeof privacySettingsSchema>;
