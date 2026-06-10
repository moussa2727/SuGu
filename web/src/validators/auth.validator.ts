// ============================================================================
// validators/auth.validator.ts — aligné sur les DTOs backend
// ============================================================================
// Sources de vérité :
//   LoginDto        : email, password (min 8), remember_me?
//   RegisterDto     : firstName (min 2), lastName (min 2), email, password (regex), phone (regex)
//   ForgotPasswordDto : email
//   ResetPasswordDto  : token, new_password (regex)
//   ChangePasswordDto : old_password, new_password (regex)
// ============================================================================
import { z } from "zod";

// Regex identiques à ceux des DTOs backend
const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const phoneRegex = /^\+?[\d\s.\-()]{7,20}$/;

// ---------------------------------------------------------------------------
// POST /auth/login — reflète LoginDto
// ---------------------------------------------------------------------------
export const loginSchema = z.object({
  email: z.string().email("Email invalide").min(1, "L'email est requis"),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères"),
  remember_me: z.boolean().optional().default(false),
});

// ---------------------------------------------------------------------------
// POST /auth/register — reflète RegisterDto
// ---------------------------------------------------------------------------
export const registerSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(50, "Le prénom ne peut pas dépasser 50 caractères"),
  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(50, "Le nom ne peut pas dépasser 50 caractères"),
  email: z.string().email("Email invalide"),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .regex(
      passwordRegex,
      "Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial",
    ),
  phone: z.string().regex(phoneRegex, "Format de téléphone invalide"),
});

// ---------------------------------------------------------------------------
// POST /auth/forgot-password — reflète ForgotPasswordDto
// ---------------------------------------------------------------------------
export const forgotPasswordSchema = z.object({
  email: z.string().email("Email invalide").min(1, "L'email est requis"),
});

// ---------------------------------------------------------------------------
// POST /auth/reset-password — reflète ResetPasswordDto
// Champs envoyés : { token, new_password }
// confirmNewPassword est uniquement côté formulaire (non envoyé au backend).
// ---------------------------------------------------------------------------
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Le token est requis"),
    new_password: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      .regex(
        passwordRegex,
        "Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial",
      ),
    confirmNewPassword: z
      .string()
      .min(1, "La confirmation du mot de passe est requise"),
  })
  .refine((data) => data.new_password === data.confirmNewPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmNewPassword"],
  });

// ---------------------------------------------------------------------------
// POST /auth/change-password — reflète ChangePasswordDto (auth.controller)
// Champs envoyés : { old_password, new_password }
// confirmNewPassword est uniquement côté formulaire (non envoyé au backend).
// ---------------------------------------------------------------------------
export const changePasswordSchema = z
  .object({
    old_password: z.string().min(1, "L'ancien mot de passe est requis"),
    new_password: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      .regex(
        passwordRegex,
        "Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial",
      ),
    confirmNewPassword: z
      .string()
      .min(1, "La confirmation du mot de passe est requise"),
  })
  .refine((data) => data.new_password === data.confirmNewPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmNewPassword"],
  });

// ---------------------------------------------------------------------------
// Types inférés (utilisés par les formulaires)
// ---------------------------------------------------------------------------
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
