// providers/AuthProvider.tsx

'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useWsStore } from '@/stores/ws.store';
import { authService } from '@/services/auth.service';
import { onTokenRefreshed } from '@/websocket/core/ws-auth-bridge';

export function AuthProvider() {
  const { user, isAuthenticated, accessToken, setAccessToken, reset } = useAuthStore();
  const { initialize, initialized } = useWsStore();
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      if (!isAuthenticated || !user) {
        setIsRestoring(false);
        return;
      }

      if (accessToken) {
        setIsRestoring(false);
        return;
      }

      try {
        const response = await authService.refreshToken();
        // ✅ Correction: response est directement { access_token: string }
        const token = response.access_token;
        
        setAccessToken(token);
        onTokenRefreshed(token);

        if (!initialized) {
          initialize(user.role as 'CLIENT' | 'MANAGER' | 'ADMIN', token);
        }
      } catch {
        reset();
      } finally {
        setIsRestoring(false);
      }
    };

    restoreSession();
  }, []);

  if (isRestoring) return null;
  return null;
}