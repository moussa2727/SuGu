// ============================================================================
// ZOD VALIDATORS - AUTH
// ============================================================================
// validators/auth.validator.ts

import { z } from 'zod';

// Regex pour validation
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const phoneRegex = /^\+?[\d\s.\-()]{7,20}$/;

export const loginSchema = z.object({
  email: z.string()
    .email('Email invalide')
    .min(1, 'L\'email est requis'),
  password: z.string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .min(1, 'Le mot de passe est requis'),
  remember_me: z.boolean().optional(),
});

export const registerSchema = z.object({
  firstName: z.string()
    .min(2, 'Le prénom doit contenir au moins 2 caractères')
    .max(50, 'Le prénom ne peut pas dépasser 50 caractères'),
  lastName: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(50, 'Le nom ne peut pas dépasser 50 caractères'),
  email: z.string()
    .email('Email invalide'),
  password: z.string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .regex(passwordRegex, 'Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial'),
  phone: z.string()
    .regex(phoneRegex, 'Format de téléphone invalide'),
})

export const forgotPasswordSchema = z.object({
  email: z.string()
    .email('Email invalide')
    .min(1, 'L\'email est requis'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Le token est requis'),
  new_password: z.string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .regex(passwordRegex, 'Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial'),
  confirmNewPassword: z.string()
    .min(1, 'La confirmation du mot de passe est requise'),
}).refine((data) => data.new_password === data.confirmNewPassword, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['confirmNewPassword'],
});

export const changePasswordSchema = z.object({
  old_password: z.string(),
  new_password: z.string(),
  confirmNewPassword: z.string(),
}).refine((data) => data.new_password === data.confirmNewPassword, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['confirmNewPassword'],
});

// Types inférés
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// Alias pour compatibilité avec les composants existants
export type LoginCredentials = LoginFormData;
export type RegisterData = RegisterFormData;
export type ForgotPasswordData = ForgotPasswordFormData;
export type ResetPasswordData = ResetPasswordFormData;