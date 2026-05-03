import { useEffect, useRef, useState, useCallback } from 'react';
import { websocketService } from '@/src/lib/websocket';
import { useAuthStore } from '@/src/stores/authStore';
import {
  WebSocketState,
  AllWebSocketEvents,
  WebSocketEventHandler,
} from '@/src/types/websocket.types';
import { Socket } from 'socket.io-client';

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
    new Map()
  );
  const socketRef = useRef<Socket | null>(null);
  const connectCalledRef = useRef(false);
  const retryCountRef = useRef(0);
  const maxRetries = 3;

  /**
   * Connexion au WebSocket
   */
  const connect = useCallback(async () => {
    // Prevent infinite retries
    if (retryCountRef.current >= maxRetries) {
      setState(prev => ({
        ...prev,
        error:
          'Serveur WebSocket non disponible. Vérifiez que le serveur backend est démarré.',
      }));
      return;
    }

    if (!token) {
      setState(prev => ({
        ...prev,
        error: "Token d'authentification requis",
      }));
      return;
    }

    if (state.isConnected || state.isConnecting) {
      return;
    }

    retryCountRef.current++;
    setState(prev => ({ ...prev, isConnecting: true, error: null }));

    try {
      await websocketService.connect(token);
      const socket = websocketService.getSocket();

      if (socket) {
        socketRef.current = socket;
        retryCountRef.current = 0; // Reset retry count on success

        // Configuration des écouteurs d'événements
        socket.on('connect', () => {
          setState(prev => ({
            ...prev,
            isConnected: true,
            isConnecting: false,
            error: null,
          }));
        });

        socket.on('disconnect', reason => {
          setState(prev => ({
            ...prev,
            isConnected: false,
            isConnecting: false,
          }));
          console.log('WebSocket déconnecté:', reason);
        });

        socket.on('connect_error', error => {
          setState(prev => ({
            ...prev,
            isConnected: false,
            isConnecting: false,
            error: error.message,
          }));
        });

        // Écoute des événements génériques
        socket.onAny((eventName, ...args) => {
          const event: AllWebSocketEvents = {
            event: eventName,
            data: args[0],
          };

          setState(prev => ({ ...prev, lastEvent: event }));

          // Notifier tous les handlers enregistrés
          const handlers = eventHandlersRef.current.get(eventName) || [];
          handlers.forEach(handler => {
            try {
              handler(event);
            } catch (error) {
              console.error("Erreur dans le handler d'événement:", error);
            }
          });
        });
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isConnecting: false,
        error: error instanceof Error ? error.message : 'Erreur de connexion',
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
    []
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
        eventName
      );
    }
  }, []);

  /**
   * Rejoindre un namespace
   */
  const joinNamespace = useCallback((namespace: string) => {
    const socket = websocketService.getSocket();
    if (socket?.connected) {
      socket.emit('joinNamespace', namespace);
    }
  }, []);

  /**
   * S'abonner aux événements d'une commande (websocket)
   */
  const subscribeToOrder = useCallback((orderId: string) => {
    websocketService.subscribeToOrder(orderId);
  }, []);

  /**
   * S'abonner aux événements utilisateur (websocket)
   */
  const subscribeToUser = useCallback((userId: string) => {
    websocketService.subscribeToUser(userId);
  }, []);

  /**
   * Se désabonner d'une room (websocket)
   */
  const unsubscribe = useCallback((room: string) => {
    websocketService.unsubscribe(room);
  }, []);

  // Connexion automatique quand le token est disponible (une seule fois)
  useEffect(() => {
    if (
      token &&
      !state.isConnected &&
      !state.isConnecting &&
      !connectCalledRef.current
    ) {
      connectCalledRef.current = true;
      connect();
    }
    // Reset le flag quand déconnecté
    if (!token) {
      connectCalledRef.current = false;
      retryCountRef.current = 0;
    }
  }, [token, state.isConnected, state.isConnecting, connect]);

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
    joinCompanyNamespace: () => joinNamespace('/companies'),
    joinProductsNamespace: () => joinNamespace('/products'),
    joinOrdersNamespace: () => joinNamespace('/orders'),
    joinReviewsNamespace: () => joinNamespace('/reviews'),
    joinPaymentsNamespace: () => joinNamespace('/payments'),
    joinAnalyticsNamespace: () => joinNamespace('/analytics'),
    joinWebhooksNamespace: () => joinNamespace('/webhooks'),
  };
};
