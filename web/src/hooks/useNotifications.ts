// ============================================================================
// HOOK - NOTIFICATIONS
// ============================================================================
// hooks/useNotifications.ts
import { useCallback, useEffect } from "react";
import { useNotificationsStore } from "@/src/stores/notifications.store";
import type {
  NotificationQueryParams,
  CreateNotificationData,
  UpdateNotificationData,
} from "@/src/types/notification";
import { useAuth } from "./useAuth";

export const useNotifications = () => {
  const { user } = useAuth();
  const {
    // State
    notifications,
    statistics,
    unreadCount,
    isLoading,
    error,
    currentPage,
    limit,
    total,
    totalPages,
    filters,
    // Actions
    fetchNotifications,
    fetchNotification,
    createNotification,
    updateNotification,
    deleteNotification,
    deleteAllNotifications,
    markAsRead,
    markAllAsRead,
    fetchUnreadCount,
    fetchStatistics,
    // Utils
    setFilters,
    setPage,
    clearError,
    reset,
  } = useNotificationsStore();

  // Charger les notifications au montage
  useEffect(() => {
    if (user) {
      fetchNotifications();
      fetchUnreadCount();
    }
  }, [user, fetchNotifications, fetchUnreadCount]);

  const handleFetchNotifications = useCallback(
    async (params?: NotificationQueryParams) => {
      await fetchNotifications(params);
    },
    [fetchNotifications],
  );

  const handleFetchNotification = useCallback(
    async (id: string) => {
      await fetchNotification(id);
    },
    [fetchNotification],
  );

  const handleCreateNotification = useCallback(
    async (data: CreateNotificationData) => {
      await createNotification(data);
    },
    [createNotification],
  );

  const handleUpdateNotification = useCallback(
    async (id: string, data: UpdateNotificationData) => {
      await updateNotification(id, data);
    },
    [updateNotification],
  );

  const handleDeleteNotification = useCallback(
    async (id: string) => {
      await deleteNotification(id);
    },
    [deleteNotification],
  );

  const handleDeleteAllNotifications = useCallback(async () => {
    await deleteAllNotifications();
  }, [deleteAllNotifications]);

  const handleMarkAsRead = useCallback(
    async (id: string) => {
      await markAsRead(id);
    },
    [markAsRead],
  );

  const handleMarkAllAsRead = useCallback(async () => {
    await markAllAsRead();
  }, [markAllAsRead]);

  const handleFetchStatistics = useCallback(async () => {
    await fetchStatistics();
  }, [fetchStatistics]);

  const handleSetFilters = useCallback(
    (newFilters: NotificationQueryParams) => {
      setFilters(newFilters);
    },
    [setFilters],
  );

  const handleSetPage = useCallback(
    (page: number) => {
      setPage(page);
    },
    [setPage],
  );

  return {
    // State
    notifications,
    statistics,
    unreadCount,
    isLoading,
    error,
    currentPage,
    limit,
    total,
    totalPages,
    filters,
    // Actions
    fetchNotifications: handleFetchNotifications,
    fetchNotification: handleFetchNotification,
    createNotification: handleCreateNotification,
    updateNotification: handleUpdateNotification,
    deleteNotification: handleDeleteNotification,
    deleteAllNotifications: handleDeleteAllNotifications,
    markAsRead: handleMarkAsRead,
    markAllAsRead: handleMarkAllAsRead,
    fetchUnreadCount,
    fetchStatistics: handleFetchStatistics,
    // Utils
    setFilters: handleSetFilters,
    setPage: handleSetPage,
    clearError,
    reset,
  };
};
