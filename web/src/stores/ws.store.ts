// ============================================================================
// WS STORE — Zustand store bridging wsManager events into reactive state
// ============================================================================

import { create } from 'zustand';
import { wsManager } from '@/websocket/core/ws-manager';
import {
  WsNamespace,
  WsNamespaceState,
  WsConnectionStatus,
  WS_NAMESPACE_CONFIGS,
} from '@/types/ws.types';

// ─── Store shape ──────────────────────────────────────────────────────────────

interface WsStoreState {
  namespaces: Record<WsNamespace, WsNamespaceState>;
  initialized: boolean;

  initialize: (userRole: 'CLIENT' | 'MANAGER' | 'ADMIN', accessToken?: string) => void;
  connectNamespace: (namespace: WsNamespace, accessToken?: string) => void;
  disconnectNamespace: (namespace: WsNamespace) => void;
  teardown: () => void;
  _syncState: (namespace: WsNamespace, state: WsNamespaceState) => void;
  isConnected: (namespace: WsNamespace) => boolean;
  getStatus: (namespace: WsNamespace) => WsConnectionStatus;
  getError: (namespace: WsNamespace) => string | null;
}

// ─── Default namespace state ─────────────────────────────────────────────────

const defaultNsState: WsNamespaceState = {
  status: 'disconnected',
  error: null,
  lastConnectedAt: null,
  reconnectAttempts: 0,
};

const allNamespaces = Object.keys(WS_NAMESPACE_CONFIGS) as WsNamespace[];

const initialNamespaces = allNamespaces.reduce(
  (acc, ns) => ({ ...acc, [ns]: defaultNsState }),
  {} as Record<WsNamespace, WsNamespaceState>,
);

// ─── Namespaces each role needs ───────────────────────────────────────────────

const ROLE_NAMESPACES: Record<string, WsNamespace[]> = {
  CLIENT: ['auth', 'cart', 'orders', 'products', 'users', 'categories'],
  MANAGER: [
    'auth',
    'cart',
    'companies',
    'orders',
    'products',
    'stock',
    'reviews',
    'users',
    'analytics',
    'categories',
  ],
  ADMIN: [
    'auth',
    'cart',
    'companies',
    'orders',
    'products',
    'stock',
    'reviews',
    'users',
    'analytics',
    'categories',
    'contacts',
  ],
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useWsStore = create<WsStoreState>((set, get) => {
  wsManager.subscribe((namespace, state) => {
    get()._syncState(namespace, state);
  });

  return {
    namespaces: initialNamespaces,
    initialized: false,

    initialize: (userRole, accessToken) => {
      if (get().initialized) return;

      const namespacesToConnect = ROLE_NAMESPACES[userRole] ?? ROLE_NAMESPACES.CLIENT;

      for (const namespace of namespacesToConnect) {
        const config = WS_NAMESPACE_CONFIGS[namespace];
        if (!config.lazyConnect) {
          // FIX: forward accessToken to every connect() call so ws-manager
          // injects it into handshake.auth.token. Without this, sockets on
          // websocket-only transports have no token and WsJwtGuard rejects them.
          wsManager.connect(namespace, accessToken);
        }
      }

      set({ initialized: true });
    },

    connectNamespace: (namespace, accessToken) => {
      wsManager.connect(namespace, accessToken);
    },

    disconnectNamespace: (namespace) => {
      wsManager.disconnect(namespace);
    },

    teardown: () => {
      wsManager.disconnectAll();
      set({
        initialized: false,
        namespaces: initialNamespaces,
      });
    },

    _syncState: (namespace, state) => {
      set((prev) => ({
        namespaces: {
          ...prev.namespaces,
          [namespace]: state,
        },
      }));
    },

    isConnected: (namespace) => {
      return get().namespaces[namespace]?.status === 'connected';
    },

    getStatus: (namespace) => {
      return get().namespaces[namespace]?.status ?? 'disconnected';
    },

    getError: (namespace) => {
      return get().namespaces[namespace]?.error ?? null;
    },
  };
});