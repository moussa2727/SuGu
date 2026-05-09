// AuthProvider.tsx - CORRECTED (no store modifications needed)
'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useWsStore } from '@/stores/ws.store';
import { authService } from '@/services/auth.service';
import { onTokenRefreshed } from '@/websocket/core/ws-auth-bridge';

export function AuthProvider() {
  const { user, isAuthenticated, accessToken, setAccessToken } = useAuthStore();
  const { initialize, initialized } = useWsStore();
  const [isRestoring, setIsRestoring] = useState(true);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    // If not authenticated at all, nothing to restore
    if (!isAuthenticated || !user) {
      setIsRestoring(false);
      return;
    }

    // If we already have a token in memory, we're good
    if (accessToken) {
      setIsRestoring(false);
      return;
    }

    // Page refresh case: restore session
    const restoreSession = async () => {
      try {
        const response = await authService.refreshToken();
        const token = response.access_token;

        // Only use existing methods - setAccessToken exists
        setAccessToken(token);
        
        // Notify ws-auth-bridge so any already-connected sockets re-handshake
        onTokenRefreshed(token);

        // Initialize WebSockets AFTER token is restored
        if (!initialized) {
          const role = user.role as 'CLIENT' | 'MANAGER' | 'ADMIN';
          initialize(role, token);
        }
      } catch (error) {
        // Refresh failed - session expired
        console.error('Session restoration failed:', error);
        // Use existing reset method
        useAuthStore.getState().reset();
      } finally {
        setIsRestoring(false);
      }
    };

    void restoreSession();
  }, []); // Empty deps - run once on mount

  // Don't render children until auth is restored (prevents race conditions)
  if (isRestoring) {
    return null;
  }

  return null;
}