import { z } from "zod";

// Regex mot de passe identique au backend
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

/**
 * Schéma de validation pour la demande de réinitialisation de mot de passe
 * Basé sur le ForgotPasswordDto du backend - CORRESPONDANCE STRICTE
 */
export const forgotPasswordSchema = z.object({
  email: z.string().email("Email invalide").min(1, "L'email est requis"),
});

/**
 * Type inféré du schéma de mot de passe oublié
 */
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/**
 * Schéma de validation pour la réinitialisation de mot de passe
 * Basé sur le ResetPasswordDto du backend - CORRESPONDANCE STRICTE
 */
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Le token est requis"),

    new_password: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      .regex(
        PASSWORD_REGEX,
        "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
      ),

    confirmNewPassword: z.string(),
  })
  .refine((data) => data.new_password === data.confirmNewPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmNewPassword"],
  });

/**
 * Type inféré du schéma de réinitialisation
 */
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
