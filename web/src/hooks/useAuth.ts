// hooks/useAuth.ts

import { useAuthStore } from '@/stores/auth.store';
import { authService } from '@/services/auth.service';

export const useAuth = () => {
  const store = useAuthStore();

  return {
    // State
    user: store.user,
    isAuthenticated: store.isAuthenticated,
    isLoading: store.isLoading,
    error: store.error,
    rememberMe: store.rememberMe,
    
    // Actions directes (sans wrapper)
    login: store.login,
    register: store.register,
    logout: store.logout,
    refreshUser: store.refreshUser,
    updateUser: store.updateUser,
    clearError: store.clearError,
    setRememberMe: store.setRememberMe,
    
    // Services directs (pas de store intermédiaire)
    forgotPassword: authService.forgotPassword.bind(authService),
    resetPassword: authService.resetPassword.bind(authService),
    changePassword: authService.changePassword.bind(authService),
  };
};