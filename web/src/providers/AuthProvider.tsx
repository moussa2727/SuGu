'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/src/stores/authStore';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initializeAuth = useAuthStore(state => state.initializeAuth);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  useEffect(() => {
    // Initialiser l'authentification au chargement
    initializeAuth();
  }, [initializeAuth]);

  return <>{children}</>;
}
