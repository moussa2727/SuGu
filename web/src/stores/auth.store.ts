// stores/auth.store.ts
import { authService } from "@/src/services/auth.service";
import type { LoginCredentials, User } from "@/src/types/auth";
import type { RegisterFormData } from "@/src/validators/auth.validator";
import { create } from "zustand";
import { useWsStore } from "./ws.store";
import { onTokenRefreshed, onLogout } from "../websocket/core/ws-auth-bridge";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  accessToken: string | null;
  rememberMe: boolean;

  login: (credentials: LoginCredentials) => Promise<void>;
  register: (
    data: RegisterFormData,
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (user: User) => void;
  setUser: (user: User | null) => void;
  setAccessToken: (token: string | null) => void;
  setRememberMe: (rememberMe: boolean) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  accessToken: null,
  rememberMe: false,
};

export const useAuthStore = create<AuthState>()((set, get) => ({
  ...initialState,

  login: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login(credentials);
      set({
        user: response.user,
        isAuthenticated: true,
        isLoading: false,
        accessToken: response.access_token,
        rememberMe: response.remember_me,
      });

      // ← Injecter le token dans le WS store
      useWsStore
        .getState()
        .initialize(
          response.user.role as "CLIENT" | "MANAGER" | "ADMIN",
          response.access_token,
        );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur de connexion";
      set({
        isLoading: false,
        error: message,
        isAuthenticated: false,
        user: null,
        accessToken: null,
      });
      throw error;
    }
  },

  register: async (data: RegisterFormData) => {
    set({ isLoading: true, error: null });
    try {
      await authService.register(data);
      set({ isLoading: false });
      return { success: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur d'inscription";
      set({ isLoading: false, error: message });
      return { success: false, error: message };
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      onLogout(); // ← Tear down propre
      set({ ...initialState });
    }
  },

  refreshUser: async () => {
    try {
      const response = await authService.refreshToken();
      set((state) => ({
        user: response.user ?? state.user,
        isAuthenticated: true,
        accessToken: response.access_token ?? state.accessToken,
        rememberMe: response.remember_me ?? state.rememberMe,
      }));

      // ← Notifier le bridge (qui notifie ws.store via subscribeToTokenRefresh)
      if (response.access_token) {
        onTokenRefreshed(response.access_token);
      }
    } catch {
      set({ ...initialState });
      onLogout(); // ← Tear down les namespaces privés
    }
  },

  updateUser: (user) => {
    set({ user });
  },

  setAccessToken: (token) => {
    set({ accessToken: token });
  },

  setUser: (user) => {
    set({ user, isAuthenticated: Boolean(user) });
  },

  setRememberMe: (rememberMe) => {
    set({ rememberMe });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set({ ...initialState });
  },
}));
