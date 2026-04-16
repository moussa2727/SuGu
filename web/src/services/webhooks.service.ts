/**
 * Service WebSocket pour les Webhooks
 * Gère la connexion Socket.IO au backend et les événements temps réel
 */

import { io, Socket } from "socket.io-client";
import { authService } from "./auth.service";
import {
  WebhookEvent,
  WebSocketConnectionStatus,
} from "@/src/types/webhooks.types";

const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_URL!;

// Callbacks pour les événements
type EventCallback = (event: WebhookEvent) => void;
type StatusCallback = (status: WebSocketConnectionStatus) => void;
type ErrorCallback = (error: Error) => void;

class WebhooksService {
  private socket: Socket | null = null;
  private eventCallbacks: Set<EventCallback> = new Set();
  private statusCallbacks: Set<StatusCallback> = new Set();
  private errorCallbacks: Set<ErrorCallback> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 3000;
  private reconnectTimer: NodeJS.Timeout | null = null;

  // ============================================================================
  // Connexion / Déconnexion
  // ============================================================================

  connect(): void {
    if (this.socket?.connected) {
      console.log("[Webhooks] Already connected");
      return;
    }

    this.notifyStatus("connecting");

    const token = authService.getToken();

    this.socket = io(`${WS_BASE_URL}/webhooks`, {
      transports: ["websocket", "polling"],
      auth: token ? { token } : undefined,
      reconnection: false, // On gère manuellement la reconnexion
    });

    this.setupEventListeners();
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.socket?.disconnect();
    this.socket = null;
    this.reconnectAttempts = 0;
    this.notifyStatus("disconnected");
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  // ============================================================================
  // Abonnements
  // ============================================================================

  subscribeToOrder(orderId: string): void {
    if (!this.socket?.connected) {
      console.warn("[Webhooks] Cannot subscribe: not connected");
      return;
    }

    this.socket.emit("subscribeToOrder", orderId);
    console.log(`[Webhooks] Subscribed to order: ${orderId}`);
  }

  subscribeToUser(userId: string): void {
    if (!this.socket?.connected) {
      console.warn("[Webhooks] Cannot subscribe: not connected");
      return;
    }

    this.socket.emit("subscribeToUser", userId);
    console.log(`[Webhooks] Subscribed to user: ${userId}`);
  }

  unsubscribe(room: string): void {
    if (!this.socket?.connected) {
      console.warn("[Webhooks] Cannot unsubscribe: not connected");
      return;
    }

    this.socket.emit("unsubscribe", room);
    console.log(`[Webhooks] Unsubscribed from: ${room}`);
  }

  // ============================================================================
  // Gestion des callbacks
  // ============================================================================

  onEvent(callback: EventCallback): () => void {
    this.eventCallbacks.add(callback);
    return () => this.eventCallbacks.delete(callback);
  }

  onStatusChange(callback: StatusCallback): () => void {
    this.statusCallbacks.add(callback);
    return () => this.statusCallbacks.delete(callback);
  }

  onError(callback: ErrorCallback): () => void {
    this.errorCallbacks.add(callback);
    return () => this.errorCallbacks.delete(callback);
  }

  // ============================================================================
  // Event Listeners Socket.IO
  // ============================================================================

  private setupEventListeners(): void {
    if (!this.socket) return;

    // Connexion établie
    this.socket.on("connect", () => {
      console.log("[Webhooks] Connected");
      this.reconnectAttempts = 0;
      this.notifyStatus("connected");
    });

    // Déconnexion
    this.socket.on("disconnect", (reason) => {
      console.log(`[Webhooks] Disconnected: ${reason}`);
      this.notifyStatus("disconnected");

      // Reconnexion automatique si ce n'est pas une déconnexion manuelle
      if (reason !== "io client disconnect") {
        this.scheduleReconnect();
      }
    });

    // Erreur de connexion
    this.socket.on("connect_error", (error) => {
      console.error("[Webhooks] Connection error:", error.message);
      this.notifyError(error);
      this.notifyStatus("error");
      this.scheduleReconnect();
    });

    // Événement webhook reçu
    this.socket.on("webhookEvent", (event: WebhookEvent) => {
      console.log(`[Webhooks] Event received: ${event.type}`);
      this.notifyEvent(event);
    });
  }

  // ============================================================================
  // Reconnexion automatique
  // ============================================================================

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error("[Webhooks] Max reconnection attempts reached");
      this.notifyStatus("error");
      return;
    }

    this.reconnectAttempts++;
    this.notifyStatus("reconnecting");

    console.log(
      `[Webhooks] Reconnecting in ${this.reconnectDelay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`,
    );

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, this.reconnectDelay);

    // Backoff exponentiel
    this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, 30000);
  }

  // ============================================================================
  // Notifications
  // ============================================================================

  private notifyEvent(event: WebhookEvent): void {
    this.eventCallbacks.forEach((callback) => {
      try {
        callback(event);
      } catch (error) {
        console.error("[Webhooks] Error in event callback:", error);
      }
    });
  }

  private notifyStatus(status: WebSocketConnectionStatus): void {
    this.statusCallbacks.forEach((callback) => {
      try {
        callback(status);
      } catch (error) {
        console.error("[Webhooks] Error in status callback:", error);
      }
    });
  }

  private notifyError(error: Error): void {
    this.errorCallbacks.forEach((callback) => {
      try {
        callback(error);
      } catch (err) {
        console.error("[Webhooks] Error in error callback:", err);
      }
    });
  }
}

export const webhooksService = new WebhooksService();
