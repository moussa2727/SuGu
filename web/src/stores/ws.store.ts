// stores/ws.store.ts
// ============================================================================
// Store Zustand pour toutes les connexions WebSocket.
// Gère : cycle de vie des namespaces, état de connexion, tokens, logs.
// ============================================================================

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { WsNamespaceClient } from '@/websocket/core/ws-namespace-client';
import { subscribeToTokenRefresh, subscribeToLogout } from '@/websocket/core/ws-auth-bridge';
import type {
  WsNamespace,
  WsConnectionState,
  WsConnectionStatus,
  WsEventMap,
} from '@/types/ws.types';

// ── Namespaces par rôle ───────────────────────────────────────────────────────

const NAMESPACES_BY_ROLE: Record<string, WsNamespace[]> = {
  CLIENT: ['/cart', '/orders', '/products', '/categories', '/reviews'],
  MANAGER: [
    '/analytics',
    '/cart',
    '/orders',
    '/products',
    '/categories',
    '/companies',
    '/reviews',
    '/stock',
    '/users',
  ],
  ADMIN: [
    '/analytics',
    '/auth',
    '/cart',
    '/categories',
    '/companies',
    '/contacts',
    '/orders',
    '/products',
    '/reviews',
    '/stock',
    '/users',
  ],
};

// ── Types du store ────────────────────────────────────────────────────────────

export interface WsLogEntry {
  id: string;
  timestamp: Date;
  namespace: WsNamespace;
  event: string;
  payload?: unknown;
}

interface WsStoreState {
  // Connexions actives
  connections: Map<WsNamespace, WsConnectionState>;
  // Clients (privé, non exposé directement)
  _clients: Map<WsNamespace, WsNamespaceClient>;
  // Historique des événements reçus (debug)
  eventLog: WsLogEntry[];
  maxLogSize: number;

  // Initialisation globale
  initialized: boolean;
  role: string | null;

  // Actions
  initialize: (role: 'CLIENT' | 'MANAGER' | 'ADMIN', token: string) => void;
  teardown: () => void;
  updateToken: (token: string) => void;
  reconnectNamespace: (ns: WsNamespace) => void;

  // Accès interne au client d'un namespace
  getClient: (ns: WsNamespace) => WsNamespaceClient | null;

  // Listeners typés (retournent un cleanup)
  on: <E extends keyof WsEventMap>(
    ns: WsNamespace,
    event: E,
    handler: (payload: WsEventMap[E]) => void,
  ) => () => void;

  emit: (ns: WsNamespace, event: string, payload?: unknown) => void;

  emitWithAck: <T = unknown>(
    ns: WsNamespace,
    event: string,
    payload?: unknown,
  ) => Promise<T>;

  // État de connexion
  getConnectionState: (ns: WsNamespace) => WsConnectionState | null;
  isConnected: (ns: WsNamespace) => boolean;
  isAnyConnected: () => boolean;
  getOverallStatus: () => WsConnectionStatus;

  // Interne
  _setConnectionState: (ns: WsNamespace, state: Partial<WsConnectionState>) => void;
  _logEvent: (ns: WsNamespace, event: string, payload?: unknown) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const SERVER_URL =
  typeof process !== 'undefined'
    ? (process.env.NEXT_PUBLIC_WS_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '')
    : '';

function makeInitialConnectionState(ns: WsNamespace): WsConnectionState {
  return {
    namespace: ns,
    status: 'disconnected',
    socketId: null,
    connectedAt: null,
    lastError: null,
    reconnectAttempts: 0,
  };
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useWsStore = create<WsStoreState>()(
  subscribeWithSelector((set, get) => ({
    connections: new Map(),
    _clients: new Map(),
    eventLog: [],
    maxLogSize: 200,
    initialized: false,
    role: null,

    // ── initialize ──────────────────────────────────────────────────────────

    initialize: (role, token) => {
      const { initialized, teardown } = get();

      // Re-initialisation si déjà initialisé (ex: changement de rôle)
      if (initialized) teardown();

      const namespaces = NAMESPACES_BY_ROLE[role] ?? [];
      const clients = new Map<WsNamespace, WsNamespaceClient>();
      const connections = new Map<WsNamespace, WsConnectionState>();

      // Snapshot du token pour la closure
      let currentToken = token;

      namespaces.forEach((ns) => {
        connections.set(ns, makeInitialConnectionState(ns));

        const client = new WsNamespaceClient({
          serverUrl: SERVER_URL,
          namespace: ns,
          getToken: () => currentToken,
          onStatusChange: (status, socketId, error) => {
            get()._setConnectionState(ns, {
              status,
              socketId,
              lastError: error ?? null,
              connectedAt: status === 'connected' ? new Date() : get().connections.get(ns)?.connectedAt ?? null,
              reconnectAttempts: client.attempts,
            });
          },
        });

        clients.set(ns, client);
        client.connect();
      });

      // S'abonner aux events bridge (token refresh, logout)
      const unsubToken = subscribeToTokenRefresh((newToken) => {
        currentToken = newToken;
        get().updateToken(newToken);
      });

      const unsubLogout = subscribeToLogout(() => {
        get().teardown();
      });

      // Stocker les unsubscribers dans le store pour nettoyage
      (get() as any)._unsubToken = unsubToken;
      (get() as any)._unsubLogout = unsubLogout;

      set({ connections, _clients: clients, initialized: true, role });
    },

    // ── teardown ────────────────────────────────────────────────────────────

    teardown: () => {
      const { _clients } = get();
      _clients.forEach((client) => client.destroy());

      // Nettoyer les subscriptions bridge
      (get() as any)._unsubToken?.();
      (get() as any)._unsubLogout?.();

      set({
        _clients: new Map(),
        connections: new Map(),
        initialized: false,
        role: null,
        eventLog: [],
      });
    },

    // ── updateToken ─────────────────────────────────────────────────────────

    updateToken: (token) => {
      const { _clients } = get();
      _clients.forEach((client) => client.updateToken(token));
    },

    // ── reconnectNamespace ──────────────────────────────────────────────────

    reconnectNamespace: (ns) => {
      const client = get()._clients.get(ns);
      if (!client) return;
      client.disconnect();
      setTimeout(() => client.connect(), 500);
    },

    // ── getClient ───────────────────────────────────────────────────────────

    getClient: (ns) => get()._clients.get(ns) ?? null,

    // ── on ──────────────────────────────────────────────────────────────────

    on: (ns, event, handler) => {
      const client = get()._clients.get(ns);
      if (!client) {
        console.warn(`[WsStore] Namespace ${ns} non initialisé.`);
        return () => {};
      }

      // Wrapper pour logger l'event
      const wrappedHandler = (payload: WsEventMap[typeof event]) => {
        get()._logEvent(ns, event as string, payload);
        handler(payload);
      };

      return client.on(event, wrappedHandler as (payload: WsEventMap[typeof event]) => void);
    },

    // ── emit ────────────────────────────────────────────────────────────────

    emit: (ns, event, payload) => {
      const client = get()._clients.get(ns);
      if (!client?.isConnected) {
        console.warn(`[WsStore] Impossible d'émettre sur ${ns} — socket non connecté`);
        return;
      }
      client.emit(event, payload);
    },

    // ── emitWithAck ─────────────────────────────────────────────────────────

    emitWithAck: (ns, event, payload) => {
      const client = get()._clients.get(ns);
      if (!client) return Promise.reject(new Error(`Namespace ${ns} non trouvé`));
      return client.emitWithAck(event, payload);
    },

    // ── getConnectionState ──────────────────────────────────────────────────

    getConnectionState: (ns) => get().connections.get(ns) ?? null,

    isConnected: (ns) => get().connections.get(ns)?.status === 'connected',

    isAnyConnected: () => {
      for (const state of get().connections.values()) {
        if (state.status === 'connected') return true;
      }
      return false;
    },

    getOverallStatus: (): WsConnectionStatus => {
      const states = Array.from(get().connections.values());
      if (states.length === 0) return 'disconnected';
      if (states.every((s) => s.status === 'connected')) return 'connected';
      if (states.some((s) => s.status === 'connected')) return 'connected';
      if (states.some((s) => s.status === 'connecting' || s.status === 'reconnecting'))
        return 'reconnecting';
      if (states.some((s) => s.status === 'error')) return 'error';
      return 'disconnected';
    },

    // ── _setConnectionState ─────────────────────────────────────────────────

    _setConnectionState: (ns, partial) => {
      set((state) => {
        const next = new Map(state.connections);
        const current = next.get(ns) ?? makeInitialConnectionState(ns);
        next.set(ns, { ...current, ...partial });
        return { connections: next };
      });
    },

    // ── _logEvent ───────────────────────────────────────────────────────────

    _logEvent: (ns, event, payload) => {
      set((state) => {
        const entry: WsLogEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date(),
          namespace: ns,
          event,
          payload,
        };
        const log = [entry, ...state.eventLog].slice(0, state.maxLogSize);
        return { eventLog: log };
      });
    },
  })),
);