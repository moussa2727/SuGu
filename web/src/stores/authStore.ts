import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { AuthState, User } from "@/src/types/auth.types";

interface AuthStore extends AuthState {
  // Actions
  setUser: (user: User) => void;
  setTokens: (token: string, refreshToken: string) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  updateUser: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // État initial
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      setUser: (user) => set({ user, isAuthenticated: true }),

      setTokens: (token, refreshToken) =>
        set({ token, refreshToken, isAuthenticated: true }),

      clearAuth: () =>
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          error: null,
        }),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      updateUser: (updates) => {
        const currentUser = get().user;
        if (currentUser) {
          set({ user: { ...currentUser, ...updates } });
        }
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);

/**
 * Hook pour accéder au store d'authentification
 */
export function useAuthStoreHook() {
  const store = useAuthStore();

  // Actions dérivées
  const login = (user: User, token: string, refreshToken: string) => {
    store.setUser(user);
    store.setTokens(token, refreshToken);
  };

  const logout = () => {
    store.clearAuth();
  };

  const hasRole = (role: string) => {
    return store.user?.role === role;
  };

  const hasAnyRole = (roles: string[]) => {
    return store.user ? roles.includes(store.user.role) : false;
  };

  const canAccess = (resource: string) => {
    if (!store.user) return false;

    const resourceAccess: Record<string, string[]> = {
      admin: ["ADMIN"],
      analytics: ["ADMIN", "MANAGER"],
      users: ["ADMIN"],
      profile: ["CLIENT", "ADMIN", "MANAGER"],
      orders: ["CLIENT", "ADMIN", "MANAGER"],
      products: ["CLIENT", "ADMIN", "MANAGER"],
      reviews: ["CLIENT", "ADMIN", "MANAGER"],
      company: ["ADMIN", "MANAGER"],
      contacts: ["ADMIN"],
      notifications: ["CLIENT", "ADMIN", "MANAGER"],
      payments: ["CLIENT", "ADMIN", "MANAGER"],
    };

    return resourceAccess[resource]?.includes(store.user.role) || false;
  };

  const isActive = () => {
    return store.user?.isActive && store.user?.canLogin;
  };

  const getDisplayName = () => {
    if (!store.user) return "";
    return store.user.firstName && store.user.lastName
      ? `${store.user.firstName} ${store.user.lastName}`
      : store.user.email;
  };

  const getInitials = () => {
    if (!store.user) return "";
    return store.user.firstName && store.user.lastName
      ? `${store.user.firstName[0]}${store.user.lastName[0]}`.toUpperCase()
      : store.user.email.substring(0, 2).toUpperCase();
  };

  return {
    // État
    ...store,

    // Actions de base
    login,
    logout,

    // Actions dérivées
    hasRole,
    hasAnyRole,
    canAccess,
    isActive,
    getDisplayName,
    getInitials,

    // Propriétés calculées
    isAdmin: store.user?.role === "ADMIN",
    isManager: store.user?.role === "MANAGER",
    isClient: store.user?.role === "CLIENT",
  };
}
