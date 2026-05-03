/**
 * Hook d'authentification complet avec validation Zod
 * Intégration stricte avec les validators backend
 */
import { useCallback, useState, useEffect } from 'react';
import { authService } from '@/src/services/auth.service';
import { useAuthStore } from '@/src/stores/authStore';
import {
  LoginCredentials,
  RegisterData,
  ForgotPasswordData,
  ResetPasswordData,
  ChangePasswordData,
  User,
  LoginResponseDto,
} from '@/src/types/auth.types';
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '@/src/validators/auth';
import { ZodError } from 'zod';

// ============================================================================
// Types pour les retours de mutations
// ============================================================================

interface MutationResult<T = unknown> {
  success?: boolean;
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
    credentials: LoginCredentials
  ) => Promise<MutationResult<LoginResponseDto>>;
  register: (data: RegisterData) => Promise<MutationResult<LoginResponseDto>>;
  logout: (allDevices?: boolean) => Promise<MutationResult<void>>;
  logoutAll: () => Promise<MutationResult<void>>;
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
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map(issue => ({
    path: issue.path.join('.'),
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

  // Initialiser l'authentification au montage
  useEffect(() => {
    store.initializeAuth();
  }, [store]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Login avec validation
  // -------------------------------------------------------------------------
  const login = useCallback(
    async (
      credentials: LoginCredentials
    ): Promise<MutationResult<LoginResponseDto>> => {
      setIsLoading(true);
      clearError();

      try {
        // Validation avec Zod
        const validationResult = loginSchema.safeParse(credentials);

        if (!validationResult.success) {
          return {
            success: false,
            error: 'Données de connexion invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        // Appel API
        const response = await authService.login(validationResult.data);

        if (!response.success) {
          setError(response.error?.message || 'Erreur de connexion');
          return { success: false, error: response.error?.message };
        }

        // Mise à jour du store
        if (response.data) {
          store.setUser(response.data.user);
          store.setTokens(
            response.data.access_token,
            response.data.refresh_token || ''
          );
        }

        return { success: true, data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { success: false, error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Register avec validation
  // -------------------------------------------------------------------------
  const register = useCallback(
    async (data: RegisterData): Promise<MutationResult<LoginResponseDto>> => {
      setIsLoading(true);
      clearError();

      try {
        // On enlève les champs frontend-only avant d'envoyer au backend
        const { confirmPassword, acceptTerms, ...registerData } = data;

        // Appel API - les données ont déjà été validées dans le formulaire
        const response = await authService.register(registerData);

        if (!response.success) {
          setError(response.error?.message || "Erreur d'inscription");
          return { success: false, error: response.error?.message };
        }

        // Mise à jour du store
        if (response.data) {
          store.setUser(response.data.user);
          store.setTokens(
            response.data.access_token,
            response.data.refresh_token || ''
          );
        }

        return { success: true, data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { success: false, error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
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
          return { success: false, error: response.error?.message };
        }

        // Clear store et tokens
        store.clearAuth();
        authService.clearTokens();

        return { success: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        // Force logout même en cas d'erreur
        store.clearAuth();
        return { success: false, error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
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
          error: response.error?.message || 'Échec du rafraîchissement',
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
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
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
            error: 'Email invalide',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await authService.forgotPassword(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de l'envoi");
          return { success: false, error: response.error?.message };
        }

        return { success: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { success: false, error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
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
            error: 'Données invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await authService.resetPassword(validationResult.data);

        if (!response.success) {
          setError(response.error?.message || 'Erreur de réinitialisation');
          return { success: false, error: response.error?.message };
        }

        return { success: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { success: false, error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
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
            error: 'Données invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await authService.changePassword(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors du changement');
          return { success: false, error: response.error?.message };
        }

        return { success: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { success: false, error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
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
          response.error?.message || 'Erreur lors de la récupération du profil'
        );
        return { success: false, error: response.error?.message };
      }

      // Mise à jour du store
      if (response.data) {
        store.setUser(response.data);
      }

      return { success: true, data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  }, [store, clearError]);

  const logoutAll = useCallback(async (): Promise<MutationResult<void>> => {
    setIsLoading(true);
    clearError();

    try {
      // Appel API pour déconnecter toutes les sessions SAUF l'admin
      const response = await authService.logoutAll();

      if (!response.success) {
        setError(response.error?.message || 'Erreur de déconnexion globale');
        return { success: false, error: response.error?.message };
      }

      // Nettoyage du store pour l'admin (rafraîchir les données si nécessaire)
      // Mais on ne déconnecte PAS l'admin lui-même
      // store.clearAuth() est retiré pour garder l'admin connecté

      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  }, [clearError]);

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
    logoutAll,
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
    [user]
  );

  const hasAnyRole = useCallback(
    (roles: string[]) => {
      return user ? roles.includes(user.role) : false;
    },
    [user]
  );

  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const isClient = user?.role === 'CLIENT';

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
