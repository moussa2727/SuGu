// providers/AuthProvider.tsx
// ============================================================================
// Responsabilité unique : restaurer la session auth au montage.
// L'initialisation WebSocket est entièrement déléguée à WsProvider.
// ============================================================================
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useAuthStore } from "@/src/stores/auth.store";

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, accessToken, isAuthenticated, refreshUser, reset } =
    useAuthStore();
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      // Déjà authentifié (hydration du store persisté)
      if (isAuthenticated && user && accessToken) {
        setIsRestoring(false);
        return;
      }

      // Tenter de restaurer via le cookie refresh_token
      try {
        await refreshUser();
      } catch {
        reset();
      } finally {
        setIsRestoring(false);
      }
    };

    restoreSession();
  }, []);

  if (isRestoring) return null;
  return <>{children}</>;
}
