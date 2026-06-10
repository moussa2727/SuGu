// websocket/core/ws-namespace-client.ts
import type {
  WsNamespace,
  WsConnectionStatus,
  WsEventMap,
} from "@/src/types/ws.types";
import { io, Socket } from "socket.io-client";

export interface WsNamespaceClientOptions {
  serverUrl: string;
  namespace: WsNamespace;
  getToken: () => string | null;
  onStatusChange: (
    status: WsConnectionStatus,
    socketId: string | null,
    error?: string,
  ) => void;
  initialReconnectDelay?: number;
  maxReconnectDelay?: number;
  maxReconnectAttempts?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Lecture du cookie access_token — méthodes natives uniquement, pas de lib
//
// Priorité :
//   1. cookieStore.get()  — API moderne W3C (Chrome 87+, Safari 16.4+)
//                           async, propre, respecte HttpOnly
//   2. document.cookie    — API synchrone historique, fallback universel
//
// cookieStore NOTE : les cookies HttpOnly ne sont PAS exposés à cookieStore
// ni à document.cookie. Si votre access_token est HttpOnly, ces deux méthodes
// retournent null et le token doit être fourni par le store applicatif (Zustand).
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Extrait un cookie par nom depuis un header `Cookie:` brut.
 * Parsing natif : split sur ';' + indexOf('='), pas de regex, pas de lib.
 * Utilisé aussi bien côté serveur (Node) que dans les tests unitaires.
 */
export function extractCookieFromHeader(
  header: string | null | undefined,
  name: string,
): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx < 0) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eqIdx + 1).trim());
    }
  }
  return null;
}

/**
 * Lit le cookie `access_token` côté navigateur.
 *
 * Tente d'abord l'API native `cookieStore` (async) — appelée ici de façon
 * synchrone via une side-effect : on lance la Promise en arrière-plan pour
 * mettre à jour un cache, et on retourne le cache ou le fallback document.cookie.
 *
 * Pourquoi ne pas simplement `await cookieStore.get()` ?
 * Parce que `connect()` est synchrone. On utilise donc un cache en mémoire
 * mis à jour dès que cookieStore répond, et on tombe sur document.cookie
 * en attendant.
 */
let _cookieStoreCache: string | null = null;

function warmCookieStoreCache(): void {
  if (typeof window === "undefined") return;
  if (!("cookieStore" in window)) return;

  // L'API cookieStore retourne null pour les cookies HttpOnly — comportement attendu
  (window as any).cookieStore
    .get("access_token")
    .then((entry: { value: string } | null) => {
      _cookieStoreCache = entry?.value ?? null;
    })
    .catch(() => {
      _cookieStoreCache = null;
    });
}

// Démarrer le cache dès le chargement du module
warmCookieStoreCache();

/**
 * Lit access_token depuis le navigateur — synchrone, sans lib.
 * Retourne null si le cookie est HttpOnly (non accessible au JS).
 */
export function readAccessTokenFromCookie(): string | null {
  if (typeof window === "undefined") return null;

  // 1. Cache cookieStore (mis à jour en arrière-plan)
  if (_cookieStoreCache !== null) return _cookieStoreCache;

  // 2. Fallback document.cookie (synchrone, universel)
  return extractCookieFromHeader(document.cookie, "access_token");
}

/**
 * Variante async — utilise cookieStore directement si disponible.
 * À utiliser quand on peut await (ex: initialisation dans un useEffect).
 */
export async function readAccessTokenFromCookieAsync(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  if ("cookieStore" in window) {
    try {
      const entry = await (window as any).cookieStore.get("access_token");
      _cookieStoreCache = entry?.value ?? null;
      return _cookieStoreCache;
    } catch {
      // cookieStore indisponible ou erreur — continuer vers fallback
    }
  }

  return extractCookieFromHeader(document.cookie, "access_token");
}

// ─────────────────────────────────────────────────────────────────────────────

type WsEventHandler = (...args: unknown[]) => void;

export class WsNamespaceClient {
  private socket: Socket | null = null;
  private status: WsConnectionStatus = "disconnected";
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;
  /** Handlers enregistrés avant/après connect — réattachés à chaque connexion */
  private readonly eventHandlers = new Map<string, Set<WsEventHandler>>();

  private readonly opts: Required<WsNamespaceClientOptions>;

  constructor(opts: WsNamespaceClientOptions) {
    this.opts = {
      initialReconnectDelay: 1000,
      maxReconnectDelay: 30000,
      maxReconnectAttempts: 10,
      ...opts,
    };
  }

  connect(): void {
    if (this.destroyed) return;
    if (this.socket?.connected) return;

    this.setStatus("connecting", null);

    // Priorité : token du store applicatif → cookie (synchrone)
    const token = this.opts.getToken() ?? readAccessTokenFromCookie();
    const url = `${this.opts.serverUrl}${this.opts.namespace}`;

    console.debug(
      `[WS ${this.opts.namespace}] connecting | tokenPresent=${!!token}`,
    );

    this.socket = io(url, {
      transports: ["websocket", "polling"],
      auth: token ? { token } : {},
      withCredentials: true,
      reconnection: false,
      timeout: 10000,
    });

    this.bindSocketEvents();
  }

  disconnect(): void {
    this.clearReconnectTimer();
    this.socket?.disconnect();
    this.socket = null;
    this.setStatus("disconnected", null);
  }

  updateToken(token: string): void {
    if (!this.socket) return;
    if (this.socket.auth && typeof this.socket.auth === "object") {
      (this.socket.auth as Record<string, string>).token = token;
    }
    // Reconnecter pour que le nouveau token soit validé par le guard serveur
    if (this.socket.connected) {
      this.socket.disconnect();
      // 'disconnect' event → scheduleReconnect() avec le token mis à jour
    }
  }

  emit<E extends string>(event: E, payload?: unknown): void {
    this.socket?.emit(event, payload);
  }

  emitWithAck<T = unknown>(event: string, payload?: unknown): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error(`Socket non connecté sur ${this.opts.namespace}`));
        return;
      }
      this.socket.emit(event, payload, (response: T) => resolve(response));
    });
  }

  on<E extends keyof WsEventMap>(
    event: E,
    handler: (payload: WsEventMap[E]) => void,
  ): () => void {
    const key = event as string;
    const fn = handler as WsEventHandler;
    if (!this.eventHandlers.has(key)) {
      this.eventHandlers.set(key, new Set());
    }
    this.eventHandlers.get(key)!.add(fn);
    this.socket?.on(key, fn);
    return () => {
      this.eventHandlers.get(key)?.delete(fn);
      this.socket?.off(key, fn);
    };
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
    this.socket?.off(
      event as string,
      handler as ((...args: unknown[]) => void) | undefined,
    );
  }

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

  destroy(): void {
    this.destroyed = true;
    this.disconnect();
  }

  private bindSocketEvents(): void {
    if (!this.socket) return;

    this.socket.on("connect", () => {
      this.reconnectAttempts = 0;
      this.setStatus("connected", this.socket!.id ?? null);
      this.attachStoredHandlers();
    });

    this.socket.on("disconnect", (reason) => {
      const SERVER_DISCONNECTS = [
        "io server disconnect",
        "server namespace disconnect",
      ];
      this.setStatus("disconnected", null);
      if (!this.destroyed && !SERVER_DISCONNECTS.includes(reason as string)) {
        this.scheduleReconnect();
      }
    });

    this.socket.on("connect_error", (err) => {
      console.error(`[WS ${this.opts.namespace}] connect_error`, err);
      this.setStatus(
        "error",
        null,
        err?.message ?? "Erreur de connexion WebSocket",
      );
      if (!this.destroyed) this.scheduleReconnect();
    });

    this.socket.on("connect_timeout", () => {
      console.error(`[WS ${this.opts.namespace}] connect_timeout`);
      this.setStatus("error", null, "Connexion WebSocket expirée");
      if (!this.destroyed) this.scheduleReconnect();
    });

    this.socket.on("forced_disconnect", (payload: { reason: string }) => {
      console.warn(`[WS ${this.opts.namespace}] forced_disconnect`, payload);
      this.disconnect();
    });
  }

  private scheduleReconnect(): void {
    if (this.destroyed) return;
    if (this.reconnectAttempts >= this.opts.maxReconnectAttempts) {
      this.setStatus("error", null, "Nombre maximal de tentatives atteint");
      return;
    }
    const delay = Math.min(
      this.opts.initialReconnectDelay * Math.pow(2, this.reconnectAttempts),
      this.opts.maxReconnectDelay,
    );
    this.reconnectAttempts++;
    this.setStatus("reconnecting", null);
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

  private attachStoredHandlers(): void {
    if (!this.socket) return;
    for (const [event, handlers] of this.eventHandlers) {
      for (const handler of handlers) {
        this.socket.off(event, handler);
        this.socket.on(event, handler);
      }
    }
  }
}
