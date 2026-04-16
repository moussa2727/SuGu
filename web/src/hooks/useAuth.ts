/**
 * Hook d'authentification complet avec validation Zod
 * Intégration stricte avec les validators backend
 */

import { useCallback, useState } from "react";
import { authService } from "@/src/services/auth.service";
import { useAuthStore } from "@/src/stores/authStore";
import {
  LoginCredentials,
  RegisterData,
  ForgotPasswordData,
  ResetPasswordData,
  ChangePasswordData,
  User,
  LoginResponseDto,
} from "@/src/types/auth.types";
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from "@/src/validators/auth";
import { ZodError } from "zod";

// ============================================================================
// Types pour les retours de mutations
// ============================================================================

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

interface UseAuthReturn {
  // État
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions auth
  login: (
    credentials: LoginCredentials,
  ) => Promise<MutationResult<LoginResponseDto>>;
  register: (data: RegisterData) => Promise<MutationResult<LoginResponseDto>>;
  logout: (allDevices?: boolean) => Promise<MutationResult<void>>;
  refreshToken: () => Promise<
    MutationResult<{ token: string; refreshToken: string }>
  >;

  // Actions password
  forgotPassword: (data: ForgotPasswordData) => Promise<MutationResult<void>>;
  resetPassword: (data: ResetPasswordData) => Promise<MutationResult<void>>;
  changePassword: (data: ChangePasswordData) => Promise<MutationResult<void>>;

  // Actions profil (basiques)
  fetchProfile: () => Promise<MutationResult<User>>;

  // Utilitaires
  clearError: () => void;
  isTokenExpired: () => boolean;
}

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError,
): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

// ============================================================================
// Hook principal
// ============================================================================

export function useAuth(): UseAuthReturn {
  const store = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Login avec validation
  // -------------------------------------------------------------------------
  const login = useCallback(
    async (
      credentials: LoginCredentials,
    ): Promise<MutationResult<LoginResponseDto>> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation avec Zod
        const validationResult = loginSchema.safeParse(credentials);

        if (!validationResult.success) {
          return {
            error: "Données de connexion invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        // Appel API
        const response = await authService.login(validationResult.data);

        if (!response.success) {
          setError(response.error?.message || "Erreur de connexion");
          return { error: response.error?.message };
        }

        // Mise à jour du store
        if (response.data) {
          store.setUser(response.data.user);
          store.setTokens(
            response.data.access_token,
            response.data.refresh_token || "",
          );
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError],
  );

  // -------------------------------------------------------------------------
  // Register avec validation
  // -------------------------------------------------------------------------
  const register = useCallback(
    async (data: RegisterData): Promise<MutationResult<LoginResponseDto>> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation - on enlève les champs frontend-only
        const {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          confirmPassword,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          acceptTerms,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          acceptMarketing,
          ...registerData
        } = data;

        const validationResult = registerSchema.safeParse(registerData);

        if (!validationResult.success) {
          return {
            error: "Données d'inscription invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        // Appel API
        const response = await authService.register(validationResult.data);

        if (!response.success) {
          setError(response.error?.message || "Erreur d'inscription");
          return { error: response.error?.message };
        }

        // Mise à jour du store
        if (response.data) {
          store.setUser(response.data.user);
          store.setTokens(
            response.data.access_token,
            response.data.refresh_token || "",
          );
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError],
  );

  // -------------------------------------------------------------------------
  // Logout
  // -------------------------------------------------------------------------
  const logout = useCallback(
    async (allDevices: boolean = false): Promise<MutationResult<void>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await authService.logout(allDevices);

        if (!response.success && !allDevices) {
          // En cas d'erreur, on force quand même le logout local
          store.clearAuth();
          return { error: response.error?.message };
        }

        // Clear store et tokens
        store.clearAuth();
        authService.clearTokens();

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        // Force logout même en cas d'erreur
        store.clearAuth();
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError],
  );

  // -------------------------------------------------------------------------
  // Rafraîchissement du token
  // -------------------------------------------------------------------------
  const refreshToken = useCallback(async (): Promise<
    MutationResult<{ token: string; refreshToken: string }>
  > => {
    try {
      const response = await authService.refreshToken();

      if (!response.success || !response.data) {
        return {
          error: response.error?.message || "Échec du rafraîchissement",
        };
      }

      // Mise à jour du store
      store.setTokens(response.data.access_token, response.data.refresh_token);

      return {
        data: {
          token: response.data.access_token,
          refreshToken: response.data.refresh_token,
        },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      return { error: message };
    }
  }, [store]);

  // -------------------------------------------------------------------------
  // Mot de passe oublié
  // -------------------------------------------------------------------------
  const forgotPassword = useCallback(
    async (data: ForgotPasswordData): Promise<MutationResult<void>> => {
      setIsLoading(true);
      clearError();

      try {
        const validationResult = forgotPasswordSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Email invalide",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await authService.forgotPassword(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de l'envoi");
          return { error: response.error?.message };
        }

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError],
  );

  // -------------------------------------------------------------------------
  // Réinitialisation du mot de passe
  // -------------------------------------------------------------------------
  const resetPassword = useCallback(
    async (data: ResetPasswordData): Promise<MutationResult<void>> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation - on enlève le champ de confirmation
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { confirmNewPassword, ...resetData } = data;

        const validationResult = resetPasswordSchema.safeParse(resetData);

        if (!validationResult.success) {
          return {
            error: "Données invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await authService.resetPassword(validationResult.data);

        if (!response.success) {
          setError(response.error?.message || "Erreur de réinitialisation");
          return { error: response.error?.message };
        }

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError],
  );

  // -------------------------------------------------------------------------
  // Changement de mot de passe
  // -------------------------------------------------------------------------
  const changePassword = useCallback(
    async (data: ChangePasswordData): Promise<MutationResult<void>> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation - on enlève le champ de confirmation
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { confirmNewPassword, ...changeData } = data;

        const validationResult = changePasswordSchema.safeParse(changeData);

        if (!validationResult.success) {
          return {
            error: "Données invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await authService.changePassword(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors du changement");
          return { error: response.error?.message };
        }

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError],
  );

  // -------------------------------------------------------------------------
  // Récupération du profil
  // -------------------------------------------------------------------------
  const fetchProfile = useCallback(async (): Promise<MutationResult<User>> => {
    setIsLoading(true);
    clearError();

    try {
      const response = await authService.getProfile();

      if (!response.success) {
        setError(
          response.error?.message || "Erreur lors de la récupération du profil",
        );
        return { error: response.error?.message };
      }

      // Mise à jour du store
      if (response.data) {
        store.setUser(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [store, clearError]);

  // -------------------------------------------------------------------------
  // Utilitaires
  // -------------------------------------------------------------------------
  const isTokenExpired = useCallback(() => {
    return authService.isTokenExpired();
  }, []);

  return {
    user: store.user,
    isAuthenticated: store.isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    refreshToken,
    forgotPassword,
    resetPassword,
    changePassword,
    fetchProfile,
    clearError,
    isTokenExpired,
  };
}

// ============================================================================
// Hook pour les permissions (à utiliser avec useAuth)
// ============================================================================

export function usePermissions() {
  const { user } = useAuthStore();

  const hasRole = useCallback(
    (role: string) => {
      return user?.role === role;
    },
    [user],
  );

  const hasAnyRole = useCallback(
    (roles: string[]) => {
      return user ? roles.includes(user.role) : false;
    },
    [user],
  );

  const isAdmin = user?.role === "ADMIN";
  const isManager = user?.role === "MANAGER";
  const isClient = user?.role === "CLIENT";

  const canManageUsers = isAdmin;
  const canViewAnalytics = isAdmin || isManager;
  const canManageCompany = isAdmin || isManager;

  return {
    hasRole,
    hasAnyRole,
    isAdmin,
    isManager,
    isClient,
    canManageUsers,
    canViewAnalytics,
    canManageCompany,
  };
}
