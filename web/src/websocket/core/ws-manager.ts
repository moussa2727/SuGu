// ============================================================================
// WEBSOCKET MANAGER — Centralized singleton managing all Socket.IO namespaces
// ============================================================================
// Responsibilities:
//  1. Create & cache one socket per namespace
//  2. Inject auth (cookies are sent automatically in browser via withCredentials;
//     the access_token is also passed in handshake.auth as fallback for
//     environments that can't send cookies)
//  3. Handle reconnection lifecycle & expose status observables
//  4. Graceful shutdown (disconnect all on logout)
// ============================================================================

import { io, Socket } from 'socket.io-client';
import {
  WsNamespace,
  WsNamespaceState,
  WsConnectionOptions,
  WS_NAMESPACE_CONFIGS,
  TypedSocket,
} from '@/types/ws.types';

// ─── Config ───────────────────────────────────────────────────────────────────

const WS_BASE_URL: string =
  (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_WS_URL : undefined) ??
  (typeof import.meta !== 'undefined'
    ? (import.meta as { env?: { NEXT_PUBLIC_WS_URL?: string } }).env?.NEXT_PUBLIC_WS_URL
    : undefined) ??
  '';

const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY_BASE = 1000;
const RECONNECT_DELAY_MAX = 10000;
const CONNECTION_TIMEOUT = 20000;

// ─── Listener registry ────────────────────────────────────────────────────────

type StatusListener = (namespace: WsNamespace, state: WsNamespaceState) => void;

// ─── Manager class ────────────────────────────────────────────────────────────

class WebSocketManager {
  private static instance: WebSocketManager;

  /** One socket per namespace */
  private sockets = new Map<WsNamespace, Socket>();

  /** Observable state per namespace */
  private states = new Map<WsNamespace, WsNamespaceState>();

  /** Status change listeners (e.g. Zustand stores, React hooks) */
  private listeners = new Set<StatusListener>();

  /** Prevent double-init race conditions */
  private initializing = new Set<WsNamespace>();

  private constructor() {}

  static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /**
   * Get or create a typed socket for the given namespace.
   * Pass `accessToken` to inject it in the handshake for non-browser environments.
   */
  getSocket<N extends WsNamespace>(
    namespace: N,
    accessToken?: string,
  ): TypedSocket<N> {
    const existing = this.sockets.get(namespace);
    if (existing) {
      return existing as TypedSocket<N>;
    }

    // If createSocket is already running for this namespace (re-entrant call),
    // bail out — the socket will be in the map once createSocket returns.
    if (this.initializing.has(namespace)) {
      throw new Error(
        `[WsManager] Re-entrant getSocket call for namespace "${namespace}". ` +
          'This is a bug — do not call getSocket inside createSocket.',
      );
    }

    return this.createSocket(namespace, accessToken);
  }

  /**
   * Explicitly connect a namespace (useful for lazy namespaces).
   */
  connect(namespace: WsNamespace, accessToken?: string): void {
    const socket = this.getSocket(namespace, accessToken);
    if (socket && !socket.connected) {
      socket.connect();
    }
  }

  /**
   * Disconnect a single namespace.
   */
  disconnect(namespace: WsNamespace): void {
    const socket = this.sockets.get(namespace);
    if (socket) {
      socket.disconnect();
      this.sockets.delete(namespace);
      this.initializing.delete(namespace);
      this.setState(namespace, { status: 'disconnected', error: null, lastConnectedAt: null, reconnectAttempts: 0 });
    }
  }

  /**
   * Disconnect ALL namespaces — call on logout.
   */
  disconnectAll(): void {
    for (const namespace of this.sockets.keys()) {
      this.disconnect(namespace);
    }
  }

  /**
   * Re-authenticate all connected sockets after a token refresh.
   * Since the backend reads from HttpOnly cookies, a page reload would
   * suffice — but for SPAs we reconnect the sockets so the new cookie is used.
   */
  async reconnectAll(accessToken?: string): Promise<void> {
    const connected = Array.from(this.sockets.keys());
    this.disconnectAll();
    // Small delay to ensure clean teardown
    await delay(150);
    for (const namespace of connected) {
      this.connect(namespace, accessToken);
    }
  }

  /**
   * Get current state for a namespace.
   */
  getState(namespace: WsNamespace): WsNamespaceState {
    return (
      this.states.get(namespace) ?? {
        status: 'disconnected',
        error: null,
        lastConnectedAt: null,
        reconnectAttempts: 0,
      }
    );
  }

  /**
   * Subscribe to state changes across all namespaces.
   * Returns an unsubscribe function.
   */
  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Returns true if at least one socket is connected.
   */
  isAnyConnected(): boolean {
    return Array.from(this.sockets.values()).some((s) => s.connected);
  }

  /**
   * Returns the set of currently connected namespaces.
   */
  getConnectedNamespaces(): WsNamespace[] {
    return Array.from(this.sockets.entries())
      .filter(([, socket]) => socket.connected)
      .map(([ns]) => ns);
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  private createSocket<N extends WsNamespace>(
    namespace: N,
    accessToken?: string,
  ): TypedSocket<N> {
    this.initializing.add(namespace);
    const config = WS_NAMESPACE_CONFIGS[namespace];

    const options: WsConnectionOptions = {
      transports: config.transports,
      withCredentials: true, // Send HttpOnly cookies on every upgrade request
      autoConnect: !config.lazyConnect,
      reconnection: true,
      reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
      reconnectionDelay: RECONNECT_DELAY_BASE,
      reconnectionDelayMax: RECONNECT_DELAY_MAX,
      timeout: CONNECTION_TIMEOUT,
      // Fallback: inject the access token in the handshake auth payload.
      // WsJwtGuard on the server checks cookies first, then this field.
      ...(accessToken ? { auth: { token: accessToken } } : {}),
    };

    const url = `${WS_BASE_URL}${config.path}`;
    const socket = io(url, options) as TypedSocket<N>;

    this.sockets.set(namespace, socket as Socket);
    this.setState(namespace, {
      status: config.lazyConnect ? 'disconnected' : 'connecting',
      error: null,
      lastConnectedAt: null,
      reconnectAttempts: 0,
    });

    this.bindLifecycleEvents(namespace, socket as Socket);
    this.initializing.delete(namespace);

    return socket;
  }

  private bindLifecycleEvents(namespace: WsNamespace, socket: Socket): void {
    socket.on('connect', () => {
      this.setState(namespace, {
        status: 'connected',
        error: null,
        lastConnectedAt: new Date(),
        reconnectAttempts: 0,
      });
    });

    socket.on('disconnect', (reason) => {
      const isExpected =
        reason === 'io client disconnect' || reason === 'io server disconnect';
      this.setState(namespace, {
        ...this.getState(namespace),
        status: isExpected ? 'disconnected' : 'reconnecting',
        error: isExpected ? null : `Disconnected: ${reason}`,
      });
    });

    socket.on('connect_error', (err) => {
      const current = this.getState(namespace);
      this.setState(namespace, {
        ...current,
        status: 'error',
        error: err.message,
        reconnectAttempts: current.reconnectAttempts + 1,
      });
    });

    socket.io.on('reconnect', (attempt) => {
      this.setState(namespace, {
        ...this.getState(namespace),
        status: 'connected',
        reconnectAttempts: attempt,
        error: null,
        lastConnectedAt: new Date(),
      });
    });

    socket.io.on('reconnect_attempt', (attempt) => {
      this.setState(namespace, {
        ...this.getState(namespace),
        status: 'reconnecting',
        reconnectAttempts: attempt,
      });
    });

    socket.io.on('reconnect_failed', () => {
      this.setState(namespace, {
        ...this.getState(namespace),
        status: 'error',
        error: 'Max reconnection attempts reached',
      });
    });
  }

  private setState(namespace: WsNamespace, state: WsNamespaceState): void {
    this.states.set(namespace, state);
    for (const listener of this.listeners) {
      listener(namespace, state);
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Singleton export ────────────────────────────────────────────────────────

export const wsManager = WebSocketManager.getInstance();