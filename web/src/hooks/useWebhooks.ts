/**
 * Hook pour gérer les Webhooks via WebSocket
 * Intégration avec le WebhooksGateway du backend
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { webhooksService } from "@/src/services/webhooks.service";
import { useWebhooksStore } from "@/src/stores/webhooksStore";
import { useAuthStore } from "@/src/stores/authStore";
import {
  WebhookEvent,
  WebhookEventType,
  WebSocketConnectionStatus,
  WebhookEventFilters,
} from "@/src/types/webhooks.types";

// ============================================================================
// Types pour les retours
// ============================================================================

interface UseWebhooksReturn {
  // État
  events: WebhookEvent[];
  unreadCount: number;
  isConnected: boolean;
  status: WebSocketConnectionStatus;
  error: string | null;

  // Actions connexion
  connect: () => void;
  disconnect: () => void;
  reconnect: () => void;

  // Actions abonnements
  subscribeToOrder: (orderId: string) => void;
  subscribeToUser: (userId: string) => void;
  unsubscribeFromOrder: (orderId: string) => void;
  unsubscribeFromUser: () => void;

  // Actions événements
  markAsRead: (eventId: string) => void;
  markAllAsRead: () => void;
  clearEvents: () => void;
  removeEvent: (eventId: string) => void;

  // Getters
  getFilteredEvents: (filters: WebhookEventFilters) => WebhookEvent[];
  getUnreadEvents: () => WebhookEvent[];
  getEventsByType: (type: WebhookEventType) => WebhookEvent[];

  // Helpers
  isSubscribedToOrder: (orderId: string) => boolean;
  isSubscribedToUser: (userId: string) => boolean;
  hasUnread: boolean;
}

// ============================================================================
// Hook principal
// ============================================================================

export function useWebhooks(): UseWebhooksReturn {
  const store = useWebhooksStore();
  const { user } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  // Références pour les callbacks
  const unsubscribeCallbacks = useRef<(() => void)[]>([]);

  // ============================================================================
  // Gestion de la connexion
  // ============================================================================

  const connect = useCallback(() => {
    webhooksService.connect();
  }, []);

  const disconnect = useCallback(() => {
    webhooksService.disconnect();
  }, []);

  const reconnect = useCallback(() => {
    disconnect();
    setTimeout(() => connect(), 100);
  }, [connect, disconnect]);

  // ============================================================================
  // Gestion des abonnements
  // ============================================================================

  const subscribeToOrder = useCallback(
    (orderId: string) => {
      webhooksService.subscribeToOrder(orderId);
      store.subscribeToOrder(orderId);
    },
    [store],
  );

  const subscribeToUser = useCallback(
    (userId: string) => {
      webhooksService.subscribeToUser(userId);
      store.subscribeToUser(userId);
    },
    [store],
  );

  const unsubscribeFromOrder = useCallback(
    (orderId: string) => {
      webhooksService.unsubscribe(`order:${orderId}`);
      store.unsubscribeFromOrder(orderId);
    },
    [store],
  );

  const unsubscribeFromUser = useCallback(() => {
    if (store.subscribedUser) {
      webhooksService.unsubscribe(`user:${store.subscribedUser}`);
      store.unsubscribeFromUser();
    }
  }, [store]);

  // ============================================================================
  // Gestion des événements
  // ============================================================================

  const markAsRead = useCallback(
    (eventId: string) => {
      store.markEventAsRead(eventId);
    },
    [store],
  );

  const markAllAsRead = useCallback(() => {
    store.markAllEventsAsRead();
  }, [store]);

  const clearEvents = useCallback(() => {
    store.clearEvents();
  }, [store]);

  const removeEvent = useCallback(
    (eventId: string) => {
      store.removeEvent(eventId);
    },
    [store],
  );

  const getFilteredEvents = useCallback(
    (filters: WebhookEventFilters) => {
      return store.getFilteredEvents(filters);
    },
    [store],
  );

  const getUnreadEvents = useCallback(() => {
    return store.getUnreadEvents();
  }, [store]);

  const getEventsByType = useCallback(
    (type: WebhookEventType) => {
      return store.getEventsByType(type);
    },
    [store],
  );

  // ============================================================================
  // Setup des listeners WebSocket
  // ============================================================================

  useEffect(() => {
    // Listener pour les événements
    const unsubscribeEvent = webhooksService.onEvent((event: WebhookEvent) => {
      store.addEvent(event);
    });

    // Listener pour les changements de statut
    const unsubscribeStatus = webhooksService.onStatusChange(
      (status: WebSocketConnectionStatus) => {
        store.setConnectionStatus(status);
      },
    );

    // Listener pour les erreurs
    const unsubscribeError = webhooksService.onError((err: Error) => {
      setError(err.message);
      store.setError(err.message);
    });

    // Stocker les fonctions de désabonnement
    unsubscribeCallbacks.current = [
      unsubscribeEvent,
      unsubscribeStatus,
      unsubscribeError,
    ];

    // Cleanup
    return () => {
      unsubscribeCallbacks.current.forEach((unsubscribe) => unsubscribe());
    };
  }, [store]);

  // ============================================================================
  // Auto-connexion et réabonnement
  // ============================================================================

  useEffect(() => {
    // Connecter si l'utilisateur est authentifié
    if (user) {
      connect();

      // Réabonner aux rooms précédentes
      if (store.subscribedUser) {
        subscribeToUser(store.subscribedUser);
      }

      store.subscribedOrders.forEach((orderId) => {
        subscribeToOrder(orderId);
      });
    }

    return () => {
      disconnect();
    };
  }, [
    user,
    connect,
    disconnect,
    subscribeToUser,
    subscribeToOrder,
    store.subscribedUser,
    store.subscribedOrders,
  ]);

  // ============================================================================
  // Helpers
  // ============================================================================

  const isSubscribedToOrder = useCallback(
    (orderId: string) => store.subscribedOrders.includes(orderId),
    [store.subscribedOrders],
  );

  const isSubscribedToUser = useCallback(
    (userId: string) => store.subscribedUser === userId,
    [store.subscribedUser],
  );

  return {
    // État
    events: store.events,
    unreadCount: store.unreadCount,
    isConnected: store.isConnected,
    status: store.status,
    error,

    // Actions connexion
    connect,
    disconnect,
    reconnect,

    // Actions abonnements
    subscribeToOrder,
    subscribeToUser,
    unsubscribeFromOrder,
    unsubscribeFromUser,

    // Actions événements
    markAsRead,
    markAllAsRead,
    clearEvents,
    removeEvent,

    // Getters
    getFilteredEvents,
    getUnreadEvents,
    getEventsByType,

    // Helpers
    isSubscribedToOrder,
    isSubscribedToUser,
    hasUnread: store.unreadCount > 0,
  };
}

// ============================================================================
// Hook simplifié pour un abonnement à une commande spécifique
// ============================================================================

export function useOrderWebhooks(orderId: string | null) {
  const { subscribeToOrder, unsubscribeFromOrder, isSubscribedToOrder } =
    useWebhooks();

  useEffect(() => {
    if (!orderId) return;

    subscribeToOrder(orderId);

    return () => {
      unsubscribeFromOrder(orderId);
    };
  }, [orderId, subscribeToOrder, unsubscribeFromOrder]);

  return {
    isSubscribed: orderId ? isSubscribedToOrder(orderId) : false,
  };
}

// ============================================================================
// Hook pour écouter un type d'événement spécifique
// ============================================================================

export function useWebhookEventListener(
  eventType: WebhookEventType,
  callback: (event: WebhookEvent) => void,
) {
  const store = useWebhooksStore();

  useEffect(() => {
    // Vérifier s'il y a déjà des événements de ce type
    const existingEvents = store.getEventsByType(eventType);
    if (existingEvents.length > 0) {
      // Appeler le callback pour les événements existants non lus
      existingEvents
        .filter((e) => !e.payload?._read)
        .forEach((event) => callback(event));
    }

    // S'abonner aux nouveaux événements
    const unsubscribe = webhooksService.onEvent((event: WebhookEvent) => {
      if (event.type === eventType) {
        callback(event);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [eventType, callback, store]);
}
