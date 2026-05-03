import { AuthState, User } from '@/src/types/auth.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface AuthStore extends AuthState {
  // Actions
  setUser: (_user: User) => void;
  setTokens: (_token: string, _refreshToken: string) => void;
  clearAuth: () => void;
  setLoading: (_loading: boolean) => void;
  setError: (_error: string | null) => void;
  clearError: () => void;
  updateUser: (_updates: Partial<User>) => void;
  initializeAuth: () => Promise<void>;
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
      setUser: _user =>
        set({ user: _user, isAuthenticated: true, isLoading: false }),

      setTokens: (_token, _refreshToken) =>
        set({
          token: _token,
          refreshToken: _refreshToken,
          isAuthenticated: true,
          isLoading: false,
        }),

      clearAuth: () =>
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          error: null,
        }),

      setLoading: _loading => set({ isLoading: _loading }),

      setError: _error => set({ error: _error }),

      clearError: () => set({ error: null }),

      updateUser: _updates => {
        const currentUser = get().user;
        if (currentUser) {
          set({ user: { ...currentUser, ..._updates } });
        }
      },

      initializeAuth: async () => {
        const { authService } = await import('@/src/services/auth.service');
        const { token, refreshToken } = authService.getTokens();

        if (token && !authService.isTokenExpired()) {
          set({ isLoading: true });

          try {
            const profileResponse = await authService.getProfile();

            if (profileResponse.success && profileResponse.data) {
              set({
                user: profileResponse.data,
                token: token,
                refreshToken: refreshToken,
                isAuthenticated: true,
                isLoading: false,
                error: null,
              });
            } else {
              set({
                user: null,
                token: null,
                refreshToken: null,
                isAuthenticated: false,
                isLoading: false,
                error: 'Session invalide',
              });
              authService.clearTokens();
            }
          } catch {
            set({
              user: null,
              token: null,
              refreshToken: null,
              isAuthenticated: false,
              isLoading: false,
              error: 'Erreur de vérification',
            });
            authService.clearTokens();
          }
        } else if (refreshToken) {
          // Essayer de rafraîchir le token
          set({ isLoading: true });
          try {
            const refreshResponse = await authService.refreshToken();
            if (refreshResponse.success && refreshResponse.data) {
              set({
                token: refreshResponse.data.access_token,
                refreshToken: refreshResponse.data.refresh_token,
                isAuthenticated: true,
                isLoading: false,
              });
            } else {
              set({
                user: null,
                token: null,
                refreshToken: null,
                isAuthenticated: false,
                isLoading: false,
              });
            }
          } catch {
            set({
              user: null,
              token: null,
              refreshToken: null,
              isAuthenticated: false,
              isLoading: false,
            });
          }
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      partialize: state => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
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
      admin: ['ADMIN'],
      analytics: ['ADMIN', 'MANAGER'],
      users: ['ADMIN'],
      profile: ['CLIENT', 'ADMIN', 'MANAGER'],
      orders: ['CLIENT', 'ADMIN', 'MANAGER'],
      products: ['CLIENT', 'ADMIN', 'MANAGER'],
      reviews: ['CLIENT', 'ADMIN', 'MANAGER'],
      company: ['ADMIN', 'MANAGER'],
      contacts: ['ADMIN'],
      notifications: ['CLIENT', 'ADMIN', 'MANAGER'],
      payments: ['CLIENT', 'ADMIN', 'MANAGER'],
    };

    return resourceAccess[resource]?.includes(store.user.role) || false;
  };

  const isActive = () => {
    return store.user?.isActive && store.user?.canLogin;
  };

  const getDisplayName = () => {
    if (!store.user) return '';
    return store.user.firstName && store.user.lastName
      ? `${store.user.firstName} ${store.user.lastName}`
      : store.user.email;
  };

  const getInitials = () => {
    if (!store.user) return '';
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
    isAdmin: store.user?.role === 'ADMIN',
    isManager: store.user?.role === 'MANAGER',
    isClient: store.user?.role === 'CLIENT',
  };
}
