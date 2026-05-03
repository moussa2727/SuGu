/**
 * Store Zustand pour la gestion des notifications
 */
import {
  NotificationResponse,
  NotificationListResponse,
  NotificationPreferences,
  NotificationStatus,
} from '@/src/types/notifications.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface NotificationsState {
  // Liste des notifications
  notifications: NotificationResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;

  // Compteur non lues
  unreadCount: number;

  // Préférences
  preferences: NotificationPreferences | null;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setNotifications: (data: NotificationListResponse) => void;
  setUnreadCount: (count: number) => void;
  setPreferences: (prefs: NotificationPreferences | null) => void;
  addNotification: (notification: NotificationResponse) => void;
  updateNotification: (
    id: string,
    updates: Partial<NotificationResponse>
  ) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  notifications: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  unreadCount: 0,
  preferences: null,
  isLoading: false,
  error: null,
};

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    set => ({
      ...initialState,

      setNotifications: data =>
        set({
          notifications: data.data,
          total: data.meta.total,
          page: data.meta.page,
          limit: data.meta.limit,
          totalPages: data.meta.totalPages,
        }),

      setUnreadCount: count =>
        set({
          unreadCount: count,
        }),

      setPreferences: prefs =>
        set({
          preferences: prefs,
        }),

      addNotification: notification =>
        set(state => ({
          notifications: [notification, ...state.notifications],
          total: state.total + 1,
          unreadCount:
            notification.status === 'PENDING'
              ? state.unreadCount + 1
              : state.unreadCount,
        })),

      updateNotification: (id, updates) =>
        set(state => ({
          notifications: state.notifications.map(n =>
            n.id === id ? { ...n, ...updates } : n
          ),
        })),

      markAsRead: id =>
        set(state => ({
          notifications: state.notifications.map(n =>
            n.id === id
              ? {
                  ...n,
                  status: 'READ' as NotificationStatus,
                  readAt: new Date().toISOString(),
                }
              : n
          ),
          unreadCount: Math.max(0, state.unreadCount - 1),
        })),

      markAllAsRead: () =>
        set(state => ({
          notifications: state.notifications.map(n =>
            n.status === 'PENDING'
              ? {
                  ...n,
                  status: 'READ' as NotificationStatus,
                  readAt: new Date().toISOString(),
                }
              : n
          ),
          unreadCount: 0,
        })),

      removeNotification: id =>
        set(state => ({
          notifications: state.notifications.filter(n => n.id !== id),
          total: state.total - 1,
          unreadCount:
            state.notifications.find(n => n.id === id)?.status === 'PENDING'
              ? Math.max(0, state.unreadCount - 1)
              : state.unreadCount,
        })),

      setLoading: isLoading => set({ isLoading }),

      setError: error => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: 'notifications-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      partialize: state => ({
        // Ne persister que les données essentielles
        preferences: state.preferences,
        unreadCount: state.unreadCount,
      }),
    }
  )
);

// Hook helper pour accéder au store
export function useNotificationsStoreHook() {
  const store = useNotificationsStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasNotifications: store.notifications.length > 0,
    unreadNotifications: store.notifications.filter(
      n => n.status === 'PENDING'
    ),
    readNotifications: store.notifications.filter(n => n.status === 'READ'),
  };
}
