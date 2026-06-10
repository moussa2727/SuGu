// ============================================================================
// SERVICE - NOTIFICATIONS
// ============================================================================
// services/notifications.service.ts
import { apiClient } from "@/src/lib/api-client";
import type {
  Notification,
  NotificationListResponse,
  CreateNotificationData,
  UpdateNotificationData,
  NotificationQueryParams,
  UnreadCountResponse,
  NotificationStatistics,
} from "@/src/types/notification";

class NotificationsService {
  private static instance: NotificationsService;

  static getInstance(): NotificationsService {
    if (!NotificationsService.instance) {
      NotificationsService.instance = new NotificationsService();
    }
    return NotificationsService.instance;
  }

  // ==================== NOTIFICATIONS ====================

  async getNotifications(
    params: NotificationQueryParams = {},
  ): Promise<NotificationListResponse> {
    const queryParams: Record<string, unknown> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) queryParams[key] = value;
    });
    return apiClient.get<NotificationListResponse>(
      "/notifications",
      queryParams,
    );
  }

  async getNotification(id: string): Promise<Notification> {
    return apiClient.get<Notification>(`/notifications/${id}`);
  }

  async createNotification(
    data: CreateNotificationData,
  ): Promise<Notification> {
    return apiClient.post<Notification>("/notifications", data);
  }

  async updateNotification(
    id: string,
    data: UpdateNotificationData,
  ): Promise<Notification> {
    return apiClient.patch<Notification>(`/notifications/${id}`, data);
  }

  async deleteNotification(id: string): Promise<void> {
    return apiClient.delete<void>(`/notifications/${id}`);
  }

  async deleteAllNotifications(): Promise<void> {
    return apiClient.delete<void>("/notifications");
  }

  // ==================== READ STATUS ====================

  async markAsRead(id: string): Promise<Notification> {
    return apiClient.patch<Notification>(`/notifications/${id}/lire`, {});
  }

  async markAllAsRead(): Promise<void> {
    return apiClient.patch<void>("/notifications/lire-toutes", {});
  }

  async getUnreadCount(): Promise<UnreadCountResponse> {
    const count = await apiClient.get<number>("/notifications/non-lues");
    return {
      count:
        typeof count === "number"
          ? count
          : ((count as { count?: number }).count ?? 0),
    };
  }

  // ==================== STATISTICS ====================

  async getStatistics(): Promise<NotificationStatistics> {
    const [notifications, unreadCount] = await Promise.all([
      this.getNotifications({ limit: 1000 }),
      this.getUnreadCount(),
    ]);

    const total = notifications.meta.total;
    const unread = unreadCount.count;
    const read = total - unread;

    const pending = notifications.data.filter(
      (n) => n.status === "PENDING",
    ).length;
    const sent = notifications.data.filter((n) => n.status === "SENT").length;
    const failed = notifications.data.filter(
      (n) => n.status === "FAILED",
    ).length;

    return {
      total,
      unread,
      read,
      pending,
      sent,
      failed,
    };
  }
}

export const notificationsService = NotificationsService.getInstance();
