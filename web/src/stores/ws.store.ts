// stores/ws.store.ts
import type {
  WsNamespace,
  WsConnectionState,
  WsConnectionStatus,
  WsEventMap,
} from "@/src/types/ws.types";
import {
  subscribeToTokenRefresh,
  subscribeToLogout,
} from "@/src/websocket/core/ws-auth-bridge";
import { WsNamespaceClient } from "@/src/websocket/core/ws-namespace-client";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

// ── Namespaces publics — allowUnauthenticated: true côté serveur ─────────────
export const PUBLIC_NAMESPACES: WsNamespace[] = [
  "/products",
  "/categories",
  "/reviews",
  "/stock",
  "/favorites",
  "/cart",
  "/orders",
];

// ── Namespaces privés supplémentaires par rôle ────────────────────────────────
const EXTRA_NAMESPACES_BY_ROLE: Record<string, WsNamespace[]> = {
  CLIENT: [],
  MANAGER: ["/analytics", "/companies", "/users"],
  ADMIN: ["/analytics", "/auth", "/companies", "/contacts", "/users"],
};

export interface WsLogEntry {
  id: string;
  timestamp: Date;
  namespace: WsNamespace;
  event: string;
  payload?: unknown;
}

interface WsStoreState {
  connections: Map<WsNamespace, WsConnectionState>;
  _clients: Map<WsNamespace, WsNamespaceClient>;
  eventLog: WsLogEntry[];
  maxLogSize: number;

  /** true dès que les 7 namespaces publics sont ouverts */
  publicInitialized: boolean;
  /** true dès que les namespaces du rôle sont aussi ouverts */
  initialized: boolean;
  role: string | null;
  /** Token actuel utilisé pour les namespaces publics */
  currentToken: string | null;

  initializePublic: () => void;
  initialize: (role: "CLIENT" | "MANAGER" | "ADMIN", token: string) => void;
  teardown: () => void;
  teardownPrivate: () => void;
  updateToken: (token: string) => void;
  reconnectNamespace: (ns: WsNamespace) => void;
  getClient: (ns: WsNamespace) => WsNamespaceClient | null;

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

  getConnectionState: (ns: WsNamespace) => WsConnectionState | null;
  isConnected: (ns: WsNamespace) => boolean;
  isAnyConnected: () => boolean;
  getOverallStatus: () => WsConnectionStatus;

  _setConnectionState: (
    ns: WsNamespace,
    state: Partial<WsConnectionState>,
  ) => void;
  _logEvent: (ns: WsNamespace, event: string, payload?: unknown) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const SERVER_URL =
  typeof process !== "undefined"
    ? (process.env.NEXT_PUBLIC_WS_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "")
    : "";

function makeInitialState(ns: WsNamespace): WsConnectionState {
  return {
    namespace: ns,
    status: "disconnected",
    socketId: null,
    connectedAt: null,
    lastError: null,
    reconnectAttempts: 0,
  };
}

/**
 * Lit access_token depuis le cookie navigateur — natif, sans lib.
 * Retourne null si le cookie est HttpOnly (non accessible au JS).
 */
function readTokenFromCookie(): string | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie;
  const idx = raw.indexOf("access_token=");
  if (idx === -1) return null;
  const start = idx + "access_token=".length;
  const end = raw.indexOf(";", start);
  const val = end === -1 ? raw.slice(start) : raw.slice(start, end);
  try {
    return decodeURIComponent(val.trim()) || null;
  } catch {
    return val.trim() || null;
  }
}

function createClient(
  ns: WsNamespace,
  getToken: () => string | null,
  get: () => WsStoreState,
): WsNamespaceClient {
  const client = new WsNamespaceClient({
    serverUrl: SERVER_URL,
    namespace: ns,
    getToken,
    onStatusChange: (status, socketId, error) => {
      get()._setConnectionState(ns, {
        status,
        socketId,
        lastError: error ?? null,
        connectedAt:
          status === "connected"
            ? new Date()
            : (get().connections.get(ns)?.connectedAt ?? null),
        reconnectAttempts: client.attempts,
      });
    },
  });
  return client;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useWsStore = create<WsStoreState>()(
  subscribeWithSelector((set, get) => ({
    connections: new Map(),
    _clients: new Map(),
    eventLog: [],
    maxLogSize: 200,
    publicInitialized: false,
    initialized: false,
    role: null,
    currentToken: null,

    // ── initializePublic ────────────────────────────────────────────────────
    // Ouvre les 7 namespaces publics dès le montage de l'app, sans token.
    // Le token sera mis à jour lors de l'authentification via initialize().

    initializePublic: () => {
      if (get().publicInitialized) return;

      const clients = new Map(get()._clients);
      const connections = new Map(get().connections);

      PUBLIC_NAMESPACES.forEach((ns) => {
        if (clients.has(ns)) return;
        connections.set(ns, makeInitialState(ns));
        // getToken lit currentToken du store (mis à jour après auth)
        const client = createClient(ns, () => get().currentToken, get);
        clients.set(ns, client);
        client.connect();
      });

      set({ connections, _clients: clients, publicInitialized: true });
    },

    // ── initialize ──────────────────────────────────────────────────────────
    // Appelé après authentification réussie.
    // 1. S'assure que les publics sont ouverts.
    // 2. Met à jour currentToken et reconnecte les sockets publics.
    // 3. Ouvre les namespaces privés du rôle.

    initialize: (role, token) => {
      const state = get();

      // Éviter les appels redondants (même user, même rôle)
      if (state.initialized && state.role === role) {
        // Juste mettre à jour le token si nécessaire
        const effectiveToken = token || readTokenFromCookie() || "";
        set({ currentToken: effectiveToken });
        state._clients.forEach((c) => c.updateToken(effectiveToken));
        return;
      }

      if (!state.publicInitialized) get().initializePublic();
      if (state.initialized) get().teardownPrivate();

      const effectiveToken = token || readTokenFromCookie() || "";
      console.debug(
        `[WsStore] initialize role=${role} tokenPresent=${!!effectiveToken}`,
      );

      // Mettre à jour currentToken dans le store
      set({ currentToken: effectiveToken });

      // Reconnecter les sockets publics avec le nouveau token
      get()._clients.forEach((client, ns) => {
        if (PUBLIC_NAMESPACES.includes(ns)) {
          client.updateToken(effectiveToken);
        }
      });

      // Ouvrir les namespaces privés
      const extraNamespaces = EXTRA_NAMESPACES_BY_ROLE[role] ?? [];
      const clients = new Map(get()._clients);
      const connections = new Map(get().connections);

      // currentToken est une variable mutable dans la closure — mise à jour
      // par subscribeToTokenRefresh sans avoir à recréer le client.
      let currentToken = effectiveToken;

      extraNamespaces.forEach((ns) => {
        if (clients.has(ns)) return;
        connections.set(ns, makeInitialState(ns));
        const client = createClient(ns, () => currentToken, get);
        clients.set(ns, client);
        client.connect();
      });

      // Nettoyer les anciennes subscriptions bridge
      (get() as any)._unsubToken?.();
      (get() as any)._unsubLogout?.();

      const unsubToken = subscribeToTokenRefresh((newToken) => {
        console.debug("[WsStore] token refreshed → updateToken");
        currentToken = newToken;
        get().updateToken(newToken);
      });

      const unsubLogout = subscribeToLogout(() => {
        get().teardownPrivate();
      });

      (get() as any)._unsubToken = unsubToken;
      (get() as any)._unsubLogout = unsubLogout;

      set({ connections, _clients: clients, initialized: true, role });
    },

    // ── teardownPrivate ─────────────────────────────────────────────────────
    // Ferme uniquement les namespaces privés.
    // Les sockets publics restent connectés — on retire juste le token
    // de leur auth (mode anonyme) sans les déconnecter.

    teardownPrivate: () => {
      const clients = new Map(get()._clients);
      const connections = new Map(get().connections);

      get()._clients.forEach((client, ns) => {
        if (PUBLIC_NAMESPACES.includes(ns)) {
          // Reconnecter en mode anonyme
          client.updateToken("");
        } else {
          client.destroy();
          clients.delete(ns);
          connections.delete(ns);
        }
      });

      (get() as any)._unsubToken?.();
      (get() as any)._unsubLogout?.();

      set({
        _clients: clients,
        connections,
        initialized: false,
        role: null,
        currentToken: null,
      });
    },

    // ── teardown ────────────────────────────────────────────────────────────
    // Ferme tout (unmount de l'app).

    teardown: () => {
      get()._clients.forEach((c) => c.destroy());
      (get() as any)._unsubToken?.();
      (get() as any)._unsubLogout?.();
      set({
        _clients: new Map(),
        connections: new Map(),
        publicInitialized: false,
        initialized: false,
        role: null,
        currentToken: null,
        eventLog: [],
      });
    },

    // ── updateToken ─────────────────────────────────────────────────────────
    // Appelé par subscribeToTokenRefresh après un refresh.
    // Met à jour currentToken et reconnecte tous les clients.

    updateToken: (token) => {
      set({ currentToken: token });
      get()._clients.forEach((client, ns) => {
        client.updateToken(token);
      });
    },

    // ── reconnectNamespace ──────────────────────────────────────────────────

    reconnectNamespace: (ns) => {
      const client = get()._clients.get(ns);
      if (!client) return;
      client.disconnect();
      setTimeout(() => client.connect(), 500);
    },

    getClient: (ns) => get()._clients.get(ns) ?? null,

    // ── on ──────────────────────────────────────────────────────────────────

    on: (ns, event, handler) => {
      const client = get()._clients.get(ns);
      if (!client) {
        console.warn(`[WsStore] Namespace ${ns} non initialisé.`);
        return () => {};
      }
      const wrapped = (payload: WsEventMap[typeof event]) => {
        get()._logEvent(ns, event as string, payload);
        handler(payload);
      };
      return client.on(
        event,
        wrapped as (payload: WsEventMap[typeof event]) => void,
      );
    },

    emit: (ns, event, payload) => {
      const client = get()._clients.get(ns);
      if (!client?.isConnected) {
        console.warn(`[WsStore] Impossible d'émettre sur ${ns} — non connecté`);
        return;
      }
      client.emit(event, payload);
    },

    emitWithAck: (ns, event, payload) => {
      const client = get()._clients.get(ns);
      if (!client)
        return Promise.reject(new Error(`Namespace ${ns} non trouvé`));
      return client.emitWithAck(event, payload);
    },

    getConnectionState: (ns) => get().connections.get(ns) ?? null,
    isConnected: (ns) => get().connections.get(ns)?.status === "connected",

    isAnyConnected: () => {
      for (const s of get().connections.values())
        if (s.status === "connected") return true;
      return false;
    },

    getOverallStatus: (): WsConnectionStatus => {
      const states = Array.from(get().connections.values());
      if (!states.length) return "disconnected";
      if (states.every((s) => s.status === "connected")) return "connected";
      if (states.some((s) => s.status === "connected")) return "connected";
      if (
        states.some(
          (s) => s.status === "connecting" || s.status === "reconnecting",
        )
      )
        return "reconnecting";
      if (states.some((s) => s.status === "error")) return "error";
      return "disconnected";
    },

    _setConnectionState: (ns, partial) => {
      set((state) => {
        const next = new Map(state.connections);
        next.set(ns, { ...(next.get(ns) ?? makeInitialState(ns)), ...partial });
        return { connections: next };
      });
    },

    _logEvent: (ns, event, payload) => {
      set((state) => {
        const entry: WsLogEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date(),
          namespace: ns,
          event,
          payload,
        };
        return {
          eventLog: [entry, ...state.eventLog].slice(0, state.maxLogSize),
        };
      });
    },
  })),
);
