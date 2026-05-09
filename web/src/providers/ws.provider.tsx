// ws.provider.tsx - MODIFIED
'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useWsStore } from '@/stores/ws.store';
import { wsManager } from '@/websocket';

interface WsContextValue {
  reconnectAll: (accessToken?: string) => Promise<void>;
}

const WsContext = createContext<WsContextValue>({
  reconnectAll: async () => {},
});

export const useWsContext = () => useContext(WsContext);

interface WsProviderProps {
  children: React.ReactNode;
}

export const WsProvider: React.FC<WsProviderProps> = ({ children }) => {
  const { user, isAuthenticated, accessToken } = useAuthStore();
  const { initialize, teardown, initialized } = useWsStore();
  
  // Track if auth has been restored on refresh
  const [authReady, setAuthReady] = useState(false);
  const wasAuthenticated = useRef<boolean | null>(null);

  //  Wait for auth to be restored (especially on page refresh)
useEffect(() => {
  if (!authReady) return;
  
  // Small delay to ensure cookies are properly set after refresh
  const timeout = setTimeout(() => {
    if (isAuthenticated && user) {
      const role = user.role as 'CLIENT' | 'MANAGER' | 'ADMIN';
      initialize(role, accessToken ?? undefined);
    }
  }, 100);
  
  return () => clearTimeout(timeout);
}, [authReady, isAuthenticated, user, accessToken, initialize]);

  useEffect(() => {
    // Don't initialize WebSockets until auth is ready
    if (!authReady) return;
    
    const previous = wasAuthenticated.current;
    const justLoggedIn = isAuthenticated && (previous === null || previous === false);
    const justLoggedOut = !isAuthenticated && previous === true;

    wasAuthenticated.current = isAuthenticated;

    if (justLoggedIn && user) {
      const role = user.role as 'CLIENT' | 'MANAGER' | 'ADMIN';
      // Pass the accessToken so it's included in handshake.auth
      // Even though we use cookies, this ensures the token is available
      // during the initial handshake before cookies are sent
      initialize(role, accessToken ?? undefined);
    }

    if (justLoggedOut) {
      teardown();
    }
  }, [isAuthenticated, user, accessToken, initialize, teardown, authReady]);

  const contextValue: WsContextValue = {
    reconnectAll: async (token?: string) => {
      await wsManager.reconnectAll(token ?? accessToken ?? undefined);
    },
  };

  return <WsContext.Provider value={contextValue}>{children}</WsContext.Provider>;
};