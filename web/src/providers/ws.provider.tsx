// providers/WsProvider.tsx
// ============================================================================
// Provider WebSocket.
// - S'initialise dès que l'utilisateur est authentifié (user + token).
// - Teardown propre au logout.
// - Écoute les events système de BaseGateway (forced_disconnect, ping).
// - Ne rend aucun UI — parent transparent.
// ============================================================================

'use client';

import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useWsStore } from '@/stores/ws.store';

export function WsProvider({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const accessToken = useAuthStore((s) => s.accessToken);

  const initialize = useWsStore((s) => s.initialize);
  const teardown = useWsStore((s) => s.teardown);
  const initialized = useWsStore((s) => s.initialized);

  const prevUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Pas authentifié → teardown si nécessaire
    if (!isAuthenticated || !user || !accessToken) {
      if (initialized) teardown();
      prevUserIdRef.current = null;
      return;
    }

    // Même utilisateur déjà initialisé → rien à faire
    if (initialized && prevUserIdRef.current === user.id) return;

    // Nouvel utilisateur ou première initialisation
    prevUserIdRef.current = user.id;
    initialize(user.role as 'CLIENT' | 'MANAGER' | 'ADMIN', accessToken);

    // Cleanup au unmount ou au changement d'utilisateur
    return () => {
      // Ne pas teardown ici car on veut que les sockets survivent
      // aux re-renders. Le teardown est géré par l'auth (logout / token expiry).
    };
  }, [isAuthenticated, user?.id, user?.role, accessToken, initialize, teardown, initialized]);

  // Cleanup final quand le provider se démonte (ex: app close)
  useEffect(() => {
    return () => {
      teardown();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}