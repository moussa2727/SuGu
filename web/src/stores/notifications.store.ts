// ============================================================================
// STORE - NOTIFICATIONS
// ============================================================================
// stores/notifications.store.ts
import { notificationsService } from "@/src/services/notifications.service";
import type {
  Notification,
  NotificationListResponse,
  NotificationQueryParams,
  NotificationStatistics,
  CreateNotificationData,
  UpdateNotificationData,
} from "@/src/types/notification";
import { create } from "zustand";

interface NotificationsStoreState {
  // State
  notifications: Notification[];
  statistics: NotificationStatistics | null;
  unreadCount: number;

  // UI State
  isLoading: boolean;
  error: string | null;

  // Pagination / Filters
  currentPage: number;
  limit: number;
  total: number;
  totalPages: number;
  filters: NotificationQueryParams;

  // Actions
  fetchNotifications: (params?: NotificationQueryParams) => Promise<void>;
  fetchNotification: (id: string) => Promise<void>;
  createNotification: (data: CreateNotificationData) => Promise<void>;
  updateNotification: (
    id: string,
    data: UpdateNotificationData,
  ) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  deleteAllNotifications: () => Promise<void>;

  // Actions - Read Status
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  fetchStatistics: () => Promise<void>;

  // Utils
  clearError: () => void;
  reset: () => void;
  setFilters: (filters: NotificationQueryParams) => void;
  setPage: (page: number) => void;
}

const initialState = {
  notifications: [],
  statistics: null,
  unreadCount: 0,
  isLoading: false,
  error: null,
  currentPage: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  filters: {},
};

export const useNotificationsStore = create<NotificationsStoreState>(
  (set, get) => ({
    ...initialState,

    // ==================== NOTIFICATIONS ====================

    fetchNotifications: async (params) => {
      set({ isLoading: true, error: null });
      try {
        const response: NotificationListResponse =
          await notificationsService.getNotifications({
            page: get().currentPage,
            limit: get().limit,
            ...get().filters,
            ...params,
          });
        set({
          notifications: response.data,
          total: response.meta.total,
          totalPages: response.meta.totalPages,
          isLoading: false,
        });
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    fetchNotification: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const notification = await notificationsService.getNotification(id);
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? notification : n,
          ),
          isLoading: false,
        }));
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    createNotification: async (data) => {
      set({ isLoading: true, error: null });
      try {
        const notification =
          await notificationsService.createNotification(data);
        set((state) => ({
          notifications: [notification, ...state.notifications],
          isLoading: false,
        }));
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    updateNotification: async (id, data) => {
      set({ isLoading: true, error: null });
      try {
        const notification = await notificationsService.updateNotification(
          id,
          data,
        );
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? notification : n,
          ),
          isLoading: false,
        }));
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    deleteNotification: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await notificationsService.deleteNotification(id);
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
          total: state.total - 1,
          isLoading: false,
        }));
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    deleteAllNotifications: async () => {
      set({ isLoading: true, error: null });
      try {
        await notificationsService.deleteAllNotifications();
        set({
          notifications: [],
          total: 0,
          unreadCount: 0,
          isLoading: false,
        });
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    // ==================== READ STATUS ====================

    markAsRead: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const notification = await notificationsService.markAsRead(id);
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? notification : n,
          ),
          unreadCount: Math.max(0, state.unreadCount - 1),
          isLoading: false,
        }));
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    markAllAsRead: async () => {
      set({ isLoading: true, error: null });
      try {
        await notificationsService.markAllAsRead();
        set((state) => ({
          notifications: state.notifications.map((n) => ({
            ...n,
            isRead: true,
          })),
          unreadCount: 0,
          isLoading: false,
        }));
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    fetchUnreadCount: async () => {
      try {
        const response = await notificationsService.getUnreadCount();
        set({ unreadCount: response?.count ?? 0 });
      } catch (error) {
        console.error("Error fetching unread count:", error);
      }
    },

    fetchStatistics: async () => {
      set({ isLoading: true, error: null });
      try {
        const statistics = await notificationsService.getStatistics();
        set({ statistics, isLoading: false });
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Erreur",
        });
      }
    },

    // ==================== UTILS ====================

    setFilters: (filters) => {
      set({ filters, currentPage: 1 });
    },

    setPage: (page) => {
      set({ currentPage: page });
    },

    clearError: () => {
      set({ error: null });
    },

    reset: () => {
      set(initialState);
    },
  }),
);
