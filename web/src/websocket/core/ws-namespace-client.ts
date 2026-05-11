// websocket/core/ws-namespace-client.ts
// ============================================================================
// Gestion d'un socket Socket.IO pour un namespace donné.
// S'occupe : connexion, reconnexion exponentielle, auth token,
// enregistrement d'écouteurs typés, et émission.
// ============================================================================

import { io, Socket } from 'socket.io-client';
import type { WsNamespace, WsConnectionStatus, WsEventMap } from '@/types/ws.types';

export interface WsNamespaceClientOptions {
  serverUrl: string;
  namespace: WsNamespace;
  getToken: () => string | null;
  onStatusChange: (status: WsConnectionStatus, socketId: string | null, error?: string) => void;
  /** Délai initial de reconnexion (ms), doublement exponentiel, max maxReconnectDelay */
  initialReconnectDelay?: number;
  maxReconnectDelay?: number;
  maxReconnectAttempts?: number;
}

export class WsNamespaceClient {
  private socket: Socket | null = null;
  private status: WsConnectionStatus = 'disconnected';
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  private readonly opts: Required<WsNamespaceClientOptions>;

  constructor(opts: WsNamespaceClientOptions) {
    this.opts = {
      initialReconnectDelay: 1000,
      maxReconnectDelay: 30000,
      maxReconnectAttempts: 10,
      ...opts,
    };
  }

  // ── Connexion ──────────────────────────────────────────────────────────────

  connect(): void {
    if (this.destroyed) return;
    if (this.socket?.connected) return;

    this.setStatus('connecting', null);

    const token = this.opts.getToken();
    const url = `${this.opts.serverUrl}${this.opts.namespace}`;

    this.socket = io(url, {
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
      withCredentials: true,
      // Désactiver la reconnexion automatique de Socket.IO
      // — on gère nous-mêmes pour contrôle total
      reconnection: false,
      timeout: 10000,
    });

    this.bindSocketEvents();
  }

  // ── Déconnexion ────────────────────────────────────────────────────────────

  disconnect(): void {
    this.clearReconnectTimer();
    this.socket?.disconnect();
    this.socket = null;
    this.setStatus('disconnected', null);
  }

  // ── Mise à jour du token (après refresh) ──────────────────────────────────

  updateToken(token: string): void {
    if (!this.socket) return;
    // Socket.IO ne supporte pas la mise à jour du handshake auth en live ;
    // on met à jour et on reconnecte si le socket n'est pas encore connecté.
    if (this.socket.auth && typeof this.socket.auth === 'object') {
      (this.socket.auth as Record<string, string>).token = token;
    }
    // Si déjà connecté, le prochain reconnect utilisera le nouveau token.
  }

  // ── Emission ───────────────────────────────────────────────────────────────

  emit<E extends string>(event: E, payload?: unknown): void {
    this.socket?.emit(event, payload);
  }

  /** Émet et attend une réponse (acknowledgement Socket.IO) */
  emitWithAck<T = unknown>(event: string, payload?: unknown): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error(`Socket non connecté sur ${this.opts.namespace}`));
        return;
      }
      this.socket.emit(event, payload, (response: T) => resolve(response));
    });
  }

  // ── Écouteurs typés ───────────────────────────────────────────────────────

  on<E extends keyof WsEventMap>(
    event: E,
    handler: (payload: WsEventMap[E]) => void,
  ): () => void {
    this.socket?.on(event as string, handler as (...args: unknown[]) => void);
    return () =>
      this.socket?.off(event as string, handler as (...args: unknown[]) => void);
  }

  once<E extends keyof WsEventMap>(
    event: E,
    handler: (payload: WsEventMap[E]) => void,
  ): void {
    this.socket?.once(event as string, handler as (...args: unknown[]) => void);
  }

  off<E extends keyof WsEventMap>(
    event: E,
    handler?: (payload: WsEventMap[E]) => void,
  ): void {
    this.socket?.off(event as string, handler as ((...args: unknown[]) => void) | undefined);
  }

  // ── État ──────────────────────────────────────────────────────────────────

  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  get socketId(): string | null {
    return this.socket?.id ?? null;
  }

  get currentStatus(): WsConnectionStatus {
    return this.status;
  }

  get attempts(): number {
    return this.reconnectAttempts;
  }

  /** Destruction définitive (nettoyage complet) */
  destroy(): void {
    this.destroyed = true;
    this.disconnect();
  }

  // ── Privé ──────────────────────────────────────────────────────────────────

  private bindSocketEvents(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.reconnectAttempts = 0;
      this.setStatus('connected', this.socket!.id ?? null);
    });

    this.socket.on('disconnect', (reason) => {
      const SERVER_DISCONNECTS: string[] = [
        'io server disconnect',
        'server namespace disconnect',
      ];
      const isServerDisconnect = SERVER_DISCONNECTS.includes(reason as string);

      this.setStatus('disconnected', null);

      // Reconnexion seulement si ce n'est pas un disconnect intentionnel
      if (!this.destroyed && !isServerDisconnect) {
        this.scheduleReconnect();
      }
    });

    this.socket.on('connect_error', (err) => {
      this.setStatus('error', null, err.message);
      if (!this.destroyed) {
        this.scheduleReconnect();
      }
    });

    // Déconnexion forcée par le serveur (BaseGateway.disconnectUserSockets)
    this.socket.on('forced_disconnect', (payload: { reason: string }) => {
      this.disconnect();
    });
  }

  private scheduleReconnect(): void {
    if (this.destroyed) return;
    if (this.reconnectAttempts >= this.opts.maxReconnectAttempts) {
      this.setStatus('error', null, 'Nombre maximal de tentatives atteint');
      return;
    }

    const delay = Math.min(
      this.opts.initialReconnectDelay * Math.pow(2, this.reconnectAttempts),
      this.opts.maxReconnectDelay,
    );

    this.reconnectAttempts++;
    this.setStatus('reconnecting', null);

    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      if (!this.destroyed) this.connect();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private setStatus(
    status: WsConnectionStatus,
    socketId: string | null,
    error?: string,
  ): void {
    this.status = status;
    this.opts.onStatusChange(status, socketId, error);
  }
}