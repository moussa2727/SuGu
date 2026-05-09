// ============================================================================
// STORE AUTHENTIFICATION (Zustand)
// ============================================================================
// stores/auth.store.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService } from '@/services/auth.service';
import type { LoginCredentials, User } from '@/types/auth';
import type { RegisterFormData } from '@/validators/auth.validator';
import { cartService } from '@/services/cart.service';

interface AuthState {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Kept in memory only — never persisted to localStorage.
  // Injected into every Socket.IO handshake (handshake.auth.token) so
  // WsJwtGuard / CategoriesGateway can authenticate the WS connection
  // on websocket-only transports where cookies are not forwarded.
  // Lost on page refresh intentionally — the /auth/refresh call below
  // restores it via setAccessToken().
  accessToken: string | null;

  // Actions
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterFormData) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<{ message: string; sessionsTerminated: number }>;
  refreshUser: () => Promise<void>;
  updateUser: (user: User) => void;
  // Called by your HTTP interceptor after a silent token refresh succeeds.
  setAccessToken: (token: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  // accessToken intentionally absent from initialState so persist() never
  // serialises it — it must only live in memory.
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...initialState,

      // Starts as null; populated by login() and setAccessToken().
      accessToken: null,

      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.login(credentials);

          // Guard: localStorage is not available in SSR environments.
          const sessionId =
            typeof window !== 'undefined'
              ? localStorage.getItem('anonymous_session_id')
              : null;

          if (sessionId) {
            try {
              await cartService.mergeCarts(sessionId);
              localStorage.removeItem('anonymous_session_id');
            } catch (mergeError) {
              console.error('Erreur lors de la fusion du panier:', mergeError);
            }
          }

          set({
            user: response.user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            // Backend returns the token as "access_token" (snake_case).
            accessToken: response.access_token ?? null,
          });
        } catch (error) {
          set({
            isLoading: false,
            error:
              error instanceof Error ? error.message : 'Erreur de connexion',
            isAuthenticated: false,
            user: null,
            accessToken: null,
          });
          throw error;
        }
      },

      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          await authService.register(data);
          set({ isLoading: false });
        } catch (error) {
          set({
            isLoading: false,
            error:
              error instanceof Error ? error.message : "Erreur d'inscription",
          });
          throw error;
        }
      },

      logout: async () => {
        set({ isLoading: true });
        try {
          await authService.logout();
          set({ ...initialState, isLoading: false, accessToken: null });
        } catch (error) {
          console.error('Logout error:', error);
          set({ ...initialState, isLoading: false, accessToken: null });
        }
      },

      logoutAll: async () => {
        set({ isLoading: true, error: null });
        try {
          const result = await authService.logoutAll();
          set({ isLoading: false });
          return result;
        } catch (error) {
          set({
            isLoading: false,
            error:
              error instanceof Error
                ? error.message
                : 'Erreur lors de la déconnexion massive',
          });
          throw error;
        }
      },

      refreshUser: async () => {
        try {
          const user = await authService.getProfile();
          set({ user, isAuthenticated: true });
        } catch (error) {
          const status =
            (error as { response?: { status?: number } })?.response?.status;
          if (status === 401 || status === 403) {
            set({ user: null, isAuthenticated: false, accessToken: null });
          }
          // Keep current auth state on network errors / 5xx.
        }
      },

      updateUser: (user) => {
        set({ user });
      },

      setAccessToken: (token) => {
        set({ accessToken: token });
      },

      clearError: () => {
        set({ error: null });
      },

      reset: () => {
        set({ ...initialState, accessToken: null });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);