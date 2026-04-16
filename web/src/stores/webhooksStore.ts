/**
 * Store Zustand pour la gestion des Webhooks
 * Stocke les événements reçus via WebSocket
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  WebhookEvent,
  WebhookEventType,
  WebSocketConnectionStatus,
  WebhookEventFilters,
} from "@/src/types/webhooks.types";

interface WebhooksState {
  // Événements
  events: WebhookEvent[];
  unreadCount: number;

  // Connexion
  isConnected: boolean;
  status: WebSocketConnectionStatus;
  error: string | null;

  // Abonnements
  subscribedOrders: string[];
  subscribedUser: string | null;

  // Actions
  addEvent: (event: WebhookEvent) => void;
  markEventAsRead: (eventId: string) => void;
  markAllEventsAsRead: () => void;
  clearEvents: () => void;
  removeEvent: (eventId: string) => void;
  setConnectionStatus: (status: WebSocketConnectionStatus) => void;
  setConnected: (connected: boolean) => void;
  setError: (error: string | null) => void;
  subscribeToOrder: (orderId: string) => void;
  unsubscribeFromOrder: (orderId: string) => void;
  subscribeToUser: (userId: string) => void;
  unsubscribeFromUser: () => void;
  getFilteredEvents: (filters: WebhookEventFilters) => WebhookEvent[];
  getUnreadEvents: () => WebhookEvent[];
  getEventsByType: (type: WebhookEventType) => WebhookEvent[];
  reset: () => void;
}

const initialState = {
  events: [],
  unreadCount: 0,
  isConnected: false,
  status: "disconnected" as WebSocketConnectionStatus,
  error: null,
  subscribedOrders: [],
  subscribedUser: null,
};

export const useWebhooksStore = create<WebhooksState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // -------------------------------------------------------------------------
      // Gestion des événements
      // -------------------------------------------------------------------------

      addEvent: (event) =>
        set((state) => ({
          events: [event, ...state.events].slice(0, 100), // Garder max 100 événements
          unreadCount: state.unreadCount + 1,
        })),

      markEventAsRead: (eventId) =>
        set((state) => {
          const event = state.events.find((e) => e.id === eventId);
          if (!event) return state;

          // Déjà lu
          const wasRead = event.payload?._read as boolean | undefined;
          if (wasRead) return state;

          // Marquer comme lu dans le payload
          const updatedEvents = state.events.map((e) =>
            e.id === eventId
              ? { ...e, payload: { ...e.payload, _read: true } }
              : e,
          );

          return {
            events: updatedEvents,
            unreadCount: Math.max(0, state.unreadCount - 1),
          };
        }),

      markAllEventsAsRead: () =>
        set((state) => ({
          events: state.events.map((e) => ({
            ...e,
            payload: { ...e.payload, _read: true },
          })),
          unreadCount: 0,
        })),

      clearEvents: () =>
        set({
          events: [],
          unreadCount: 0,
        }),

      removeEvent: (eventId) =>
        set((state) => {
          const event = state.events.find((e) => e.id === eventId);
          const wasUnread = event && !(event.payload?._read as boolean);

          return {
            events: state.events.filter((e) => e.id !== eventId),
            unreadCount: wasUnread
              ? Math.max(0, state.unreadCount - 1)
              : state.unreadCount,
          };
        }),

      // -------------------------------------------------------------------------
      // Gestion de la connexion
      // -------------------------------------------------------------------------

      setConnectionStatus: (status) =>
        set({
          status,
          isConnected: status === "connected",
        }),

      setConnected: (connected) =>
        set({
          isConnected: connected,
          status: connected ? "connected" : "disconnected",
        }),

      setError: (error) => set({ error }),

      // -------------------------------------------------------------------------
      // Gestion des abonnements
      // -------------------------------------------------------------------------

      subscribeToOrder: (orderId) =>
        set((state) => ({
          subscribedOrders: [...new Set([...state.subscribedOrders, orderId])],
        })),

      unsubscribeFromOrder: (orderId) =>
        set((state) => ({
          subscribedOrders: state.subscribedOrders.filter(
            (id) => id !== orderId,
          ),
        })),

      subscribeToUser: (userId) =>
        set({
          subscribedUser: userId,
        }),

      unsubscribeFromUser: () =>
        set({
          subscribedUser: null,
        }),

      // -------------------------------------------------------------------------
      // Filtres et getters
      // -------------------------------------------------------------------------

      getFilteredEvents: (filters) => {
        const state = get();
        return state.events.filter((event) => {
          // Filtre par type
          if (filters.types?.length && !filters.types.includes(event.type)) {
            return false;
          }

          // Filtre par provider
          if (
            filters.providers?.length &&
            !filters.providers.includes(event.provider)
          ) {
            return false;
          }

          // Filtre par date
          if (filters.startDate || filters.endDate) {
            const eventDate = new Date(event.timestamp);
            if (filters.startDate && eventDate < new Date(filters.startDate)) {
              return false;
            }
            if (filters.endDate && eventDate > new Date(filters.endDate)) {
              return false;
            }
          }

          // Filtre par lu/non lu
          if (filters.read !== undefined) {
            const isRead = event.payload?._read as boolean;
            if (isRead !== filters.read) {
              return false;
            }
          }

          return true;
        });
      },

      getUnreadEvents: () => {
        const state = get();
        return state.events.filter((e) => !e.payload?._read);
      },

      getEventsByType: (type) => {
        const state = get();
        return state.events.filter((e) => e.type === type);
      },

      reset: () => set(initialState),
    }),
    {
      name: "webhooks-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Persister les événements et abonnements
        events: state.events,
        subscribedOrders: state.subscribedOrders,
        subscribedUser: state.subscribedUser,
      }),
    },
  ),
);

// Hook helper
export function useWebhooksStoreHook() {
  const store = useWebhooksStore();

  return {
    ...store,

    // Getters dérivés
    hasUnread: store.unreadCount > 0,
    hasEvents: store.events.length > 0,
    isSubscribedToOrder: (orderId: string) =>
      store.subscribedOrders.includes(orderId),
    isSubscribedToUser: (userId: string) => store.subscribedUser === userId,

    // Statistiques
    paymentEvents: store.getEventsByType(WebhookEventType.PAYMENT_SUCCEEDED)
      .length,
    orderEvents: store.getEventsByType(WebhookEventType.ORDER_CREATED).length,
  };
}
