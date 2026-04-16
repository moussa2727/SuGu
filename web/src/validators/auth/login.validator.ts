import { z } from "zod";

// Regex mot de passe identique au backend
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

/**
 * Schéma de validation pour la connexion des utilisateurs
 * Basé sur le LoginDto du backend - CORRESPONDANCE STRICTE
 */
export const loginSchema = z.object({
  email: z.string().email("Email invalide").min(1, "L'email est requis"),

  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      PASSWORD_REGEX,
      "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
    ),

  remember_me: z.boolean().default(false).optional(),
});

/**
 * Type inféré du schéma de connexion
 */
export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Schéma pour la déconnexion
 * Basé sur le LogoutDto du backend - CORRESPONDANCE STRICTE
 */
export const logoutSchema = z.object({
  refresh_token: z
    .string()
    .min(1, "Le refresh token doit être une chaîne de caractères")
    .optional(),
});

/**
 * Type inféré du schéma de déconnexion
 */
export type LogoutInput = z.infer<typeof logoutSchema>;

/**
 * Schéma pour le rafraîchissement du token
 * Basé sur le RefreshTokenDto du backend - CORRESPONDANCE STRICTE
 */
export const refreshTokenSchema = z.object({
  refresh_token: z
    .string()
    .min(1, "Le refresh token doit être une chaîne de caractères")
    .optional(),
});

/**
 * Type inféré du schéma de rafraîchissement
 */
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
