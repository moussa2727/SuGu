// stores/auth.store.ts

import { create } from 'zustand';
import { authService } from '@/services/auth.service';
import type { LoginCredentials, User } from '@/types/auth';
import type { RegisterFormData } from '@/validators/auth.validator';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  accessToken: string | null;
  rememberMe: boolean;

  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterFormData) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (user: User) => void;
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

// stores/auth.store.ts - méthode login

login: async (credentials: LoginCredentials) => {
  set({ isLoading: true, error: null });
  try {
    const response = await authService.login(credentials);
    //  Maintenant response contient directement { access_token, user, remember_me, ... }
    set({
      user: response.user,
      isAuthenticated: true,
      isLoading: false,
      accessToken: response.access_token,
      rememberMe: response.remember_me,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur de connexion';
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
    return { success: true };  //  ajouter retour
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur d'inscription";
    set({ isLoading: false, error: message });
    return { success: false, error: message };  //  ajouter retour
  }
},

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      set({ ...initialState });
    }
  },

  refreshUser: async () => {
    try {
      const user = await authService.getProfile();
      set({ user, isAuthenticated: true });
    } catch {
      set({ user: null, isAuthenticated: false, accessToken: null });
    }
  },

  updateUser: (user) => {
    set({ user });
  },

  setAccessToken: (token) => {
    set({ accessToken: token });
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