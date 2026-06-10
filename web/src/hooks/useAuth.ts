// hooks/useAuth.ts
import { authService } from "@/src/services/auth.service";
import { useAuthStore } from "@/src/stores/auth.store";

export const useAuth = () => {
  const store = useAuthStore();

  const logoutAll = async () => {
    if (store.user?.role !== "ADMIN") {
      throw new Error("Action réservée aux administrateurs");
    }
    return authService.logoutAll();
  };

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

    // Gardée par rôle
    logoutAll,
  };
};
