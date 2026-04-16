import { useEffect, useRef, useState, useCallback } from "react";
import { Socket } from "socket.io-client";
import { websocketService } from "@/src/lib/websocket";
import { useAuthStore } from "@/src/stores/authStore";
import {
  WebSocketState,
  WebSocketEvent,
  WebSocketEventHandler,
} from "@/src/types/websocket.types";

/**
 * Hook principal pour la gestion WebSocket
 */
export const useWebSocket = () => {
  const { token } = useAuthStore();
  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    lastEvent: null,
  });

  const eventHandlersRef = useRef<Map<string, WebSocketEventHandler[]>>(
    new Map(),
  );
  const socketRef = useRef<Socket | null>(null);

  /**
   * Connexion au WebSocket
   */
  const connect = useCallback(async () => {
    if (!token) {
      setState((prev) => ({
        ...prev,
        error: "Token d'authentification requis",
      }));
      return;
    }

    if (state.isConnected || state.isConnecting) {
      return;
    }

    setState((prev) => ({ ...prev, isConnecting: true, error: null }));

    try {
      await websocketService.connect(token);
      const socket = websocketService.getSocket();

      if (socket) {
        socketRef.current = socket;

        // Configuration des écouteurs d'événements
        socket.on("connect", () => {
          setState((prev) => ({
            ...prev,
            isConnected: true,
            isConnecting: false,
            error: null,
          }));
        });

        socket.on("disconnect", (reason) => {
          setState((prev) => ({
            ...prev,
            isConnected: false,
            isConnecting: false,
          }));
          console.log("WebSocket déconnecté:", reason);
        });

        socket.on("connect_error", (error) => {
          setState((prev) => ({
            ...prev,
            isConnected: false,
            isConnecting: false,
            error: error.message,
          }));
        });

        // Écoute des événements génériques
        socket.onAny((eventName, ...args) => {
          const event: WebSocketEvent = {
            event: eventName,
            data: args[0],
          };

          setState((prev) => ({ ...prev, lastEvent: event }));

          // Notifier tous les handlers enregistrés
          const handlers = eventHandlersRef.current.get(eventName) || [];
          handlers.forEach((handler) => {
            try {
              handler(event);
            } catch (error) {
              console.error("Erreur dans le handler d'événement:", error);
            }
          });
        });
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isConnecting: false,
        error: error instanceof Error ? error.message : "Erreur de connexion",
      }));
    }
  }, [token, state.isConnected, state.isConnecting]);

  /**
   * Déconnexion du WebSocket
   */
  const disconnect = useCallback(() => {
    websocketService.disconnect();
    socketRef.current = null;
    setState({
      isConnected: false,
      isConnecting: false,
      error: null,
      lastEvent: null,
    });
  }, []);

  /**
   * S'abonner à un événement spécifique
   */
  const on = useCallback(
    (eventName: string, handler: WebSocketEventHandler) => {
      const handlers = eventHandlersRef.current.get(eventName) || [];
      handlers.push(handler);
      eventHandlersRef.current.set(eventName, handlers);

      // Retourner une fonction de désabonnement
      return () => {
        const currentHandlers = eventHandlersRef.current.get(eventName) || [];
        const index = currentHandlers.indexOf(handler);
        if (index > -1) {
          currentHandlers.splice(index, 1);
          eventHandlersRef.current.set(eventName, currentHandlers);
        }
      };
    },
    [],
  );

  /**
   * Envoyer un événement
   */
  const emit = useCallback((eventName: string, data?: unknown) => {
    const socket = websocketService.getSocket();
    if (socket?.connected) {
      socket.emit(eventName, data);
    } else {
      console.warn(
        "WebSocket non connecté, impossible d'envoyer l'événement:",
        eventName,
      );
    }
  }, []);

  /**
   * Rejoindre un namespace
   */
  const joinNamespace = useCallback((namespace: string) => {
    const socket = websocketService.getSocket();
    if (socket?.connected) {
      socket.emit("joinNamespace", namespace);
    }
  }, []);

  /**
   * S'abonner aux événements d'une commande (webhooks)
   */
  const subscribeToOrder = useCallback((orderId: string) => {
    websocketService.subscribeToOrder(orderId);
  }, []);

  /**
   * S'abonner aux événements utilisateur (webhooks)
   */
  const subscribeToUser = useCallback((userId: string) => {
    websocketService.subscribeToUser(userId);
  }, []);

  /**
   * Se désabonner d'une room (webhooks)
   */
  const unsubscribe = useCallback((room: string) => {
    websocketService.unsubscribe(room);
  }, []);

  // Connexion automatique quand le token est disponible
  useEffect(() => {
    if (token && !state.isConnected && !state.isConnecting) {
      connect();
    }
  }, [token, connect, state.isConnected, state.isConnecting]);

  // Health check périodique
  useEffect(() => {
    if (!state.isConnected) return;

    const interval = setInterval(async () => {
      const isHealthy = await websocketService.healthCheck();
      if (!isHealthy && state.isConnected) {
        console.log("Health check failed, attempting reconnection...");
        setState((prev) => ({ ...prev, isConnected: false }));
        connect();
      }
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [state.isConnected, connect]);

  // Déconnexion quand le composant est démonté ou que l'utilisateur se déconnecte
  useEffect(() => {
    return () => {
      if (socketRef.current?.connected) {
        disconnect();
      }
    };
  }, [disconnect]);

  return {
    // État
    isConnected: state.isConnected,
    isConnecting: state.isConnecting,
    error: state.error,
    lastEvent: state.lastEvent,

    // Méthodes
    connect,
    disconnect,
    on,
    emit,
    joinNamespace,

    // Webhooks
    subscribeToOrder,
    subscribeToUser,
    unsubscribe,

    // Namespaces
    joinCompanyNamespace: () => joinNamespace("/companies"),
    joinProductsNamespace: () => joinNamespace("/products"),
    joinOrdersNamespace: () => joinNamespace("/orders"),
    joinReviewsNamespace: () => joinNamespace("/reviews"),
    joinPaymentsNamespace: () => joinNamespace("/payments"),
    joinAnalyticsNamespace: () => joinNamespace("/analytics"),
    joinWebhooksNamespace: () => joinNamespace("/webhooks"),
  };
};
