/**
 * Types pour l'authentification
 */

export enum UserRole {
  CLIENT = "CLIENT",
  ADMIN = "ADMIN",
  MANAGER = "MANAGER",
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  canLogin: boolean;
  isTemporarilyLoggedOut: boolean;
  logoutUntil: Date | null;
  lastLogin: Date | null;
  loginCount: number;
  // Optionnels car non retournés par LoginResponseDto
  lastLogout?: Date | null;
  logoutCount?: number;
  createdAt?: Date;
  updatedAt?: Date;
  avatarUrl?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  acceptMarketing?: boolean;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  token: string;
  new_password: string;
  confirmNewPassword?: string; // Frontend only
}

export interface ChangePasswordData {
  old_password: string;
  new_password: string;
  confirmNewPassword?: string; // Frontend only
}

export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  emailNotifications?: boolean;
  smsNotifications?: boolean;
  pushNotifications?: boolean;
  bio?: string;
  website?: string;
  location?: string;
  socialLinks?: {
    linkedin?: string;
    twitter?: string;
    github?: string;
    facebook?: string;
    instagram?: string;
  };
  language?: "fr" | "en" | "es" | "de" | "it" | "pt";
  timezone?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshTokenResponse {
  token: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, unknown> | string | number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
}

/**
 * Token Payload Interface
 * Correspondance stricte avec TokenPayload du backend
 */
export interface TokenPayload {
  sub: string; // User ID (subject)
  email: string; // User email
  role: string; // User role
  iat?: number; // Issued at
  exp?: number; // Expiration time
}

/**
 * Access Token Payload Interface
 * Correspondance stricte avec AccessTokenPayload du backend
 */
export interface AccessTokenPayload extends TokenPayload {
  type: "access";
}

/**
 * Refresh Token Payload Interface
 * Correspondance stricte avec RefreshTokenPayload du backend
 */
export interface RefreshTokenPayload extends TokenPayload {
  type: "refresh";
}

/**
 * Login Response DTO Interface
 * Correspondance stricte avec LoginResponseDto du backend
 */
export interface LoginResponseDto {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  remember_me: boolean;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
    role: UserRole;
    isActive: boolean;
    canLogin: boolean;
    isTemporarilyLoggedOut: boolean;
    logoutUntil: Date | null;
    lastLogin: Date | null;
    loginCount: number;
  };
}

/**
 * Refresh Token Response DTO Interface
 * Correspondance stricte avec RefreshTokenResponseDto du backend
 */
export interface RefreshTokenResponseDto {
  access_token: string;
  refresh_token: string;
}
