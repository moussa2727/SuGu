// ============================================================================
// HOOKS PERSONNALISÉS - AUTH
// ============================================================================
// hooks/useAuth.ts

import { useAuthStore } from '@/stores/auth.store';
import { authService } from '@/services/auth.service';
import { useCallback } from 'react';
import type { LoginCredentials } from '@/types/auth';
import type {
  RegisterFormData,
  ForgotPasswordFormData,
  ResetPasswordFormData,
  ChangePasswordFormData,
} from '@/validators/auth.validator';

export const useAuth = () => {
  const {
    user,
    isAuthenticated,
    isLoading,
    error,
    login: storeLogin,
    register: storeRegister,
    logout: storeLogout,
    logoutAll: storeLogoutAll,
    refreshUser,
    updateUser,
    clearError,
  } = useAuthStore();

  const handleLogin = useCallback(async (credentials: LoginCredentials) => {
    try {
      await storeLogin(credentials);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur de connexion',
      };
    }
  }, [storeLogin]);

  const handleRegister = useCallback(async (data: RegisterFormData) => {
    try {
      await storeRegister(data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Erreur d'inscription",
      };
    }
  }, [storeRegister]);

  const handleLogout = useCallback(async () => {
    try {
      await storeLogout();
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false };
    }
  }, [storeLogout]);

   const handleLogoutAll = useCallback(async () => {
    try {
      const result = await storeLogoutAll();
      return { 
        success: true, 
        message: result.message,
        sessionsTerminated: result.sessionsTerminated 
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur lors de la déconnexion massive',
      };
    }
  }, [storeLogoutAll]);

  const handleRefreshUser = useCallback(async () => {
    try {
      await refreshUser();
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur lors du rafraîchissement',
      };
    }
  }, [refreshUser]);

  const handleForgotPassword = useCallback(async (data: ForgotPasswordFormData) => {
    try {
      await authService.forgotPassword(data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur lors de la demande',
      };
    }
  }, []);

  const handleResetPassword = useCallback(async (data: ResetPasswordFormData) => {
    try {
      await authService.resetPassword(data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur lors de la réinitialisation',
      };
    }
  }, []);

  const handleChangePassword = useCallback(async (data: ChangePasswordFormData) => {
    try {
      await authService.changePassword(data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur lors du changement de mot de passe',
      };
    }
  }, []);

  return {
    // State
    user,
    isAuthenticated,
    isLoading,
    error,
    // Actions
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    logoutAll: handleLogoutAll,
    refreshUser: handleRefreshUser,
    forgotPassword: handleForgotPassword,
    resetPassword: handleResetPassword,
    changePassword: handleChangePassword,
    updateUser,
    clearError,
  };
};