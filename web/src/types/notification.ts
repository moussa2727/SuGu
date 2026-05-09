// ============================================================================
// TYPES - NOTIFICATIONS
// ============================================================================
// types/notification.ts

export type NotificationType = 'ORDER_STATUS' | 'DELIVERY' | 'STOCK_ALERT' | 'SYSTEM' | 'PROMOTION';
export type NotificationChannel = 'EMAIL' | 'IN_APP' | 'PUSH';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  channel: NotificationChannel;
  status: NotificationStatus;
  isRead: boolean;
  readAt: Date | null;
  sentAt: Date | null;
  resourceType?: string;
  resourceId?: string;
  data?: Record<string, unknown>;
  retryCount?: number;
  lastRetryAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationListResponse {
  data: Notification[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateNotificationData {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  channel?: NotificationChannel;
  resourceType?: string;
  resourceId?: string;
  status?: NotificationStatus;
}

export interface UpdateNotificationData {
  title?: string;
  message?: string;
  type?: NotificationType;
  channel?: NotificationChannel;
  status?: NotificationStatus;
  isRead?: boolean;
  readAt?: Date | null;
  sentAt?: Date | null;
  data?: Record<string, unknown>;
}

export interface NotificationQueryParams {
  page?: number;
  limit?: number;
  type?: NotificationType;
  channel?: NotificationChannel;
  status?: NotificationStatus;
  unreadOnly?: boolean;
}

export interface UnreadCountResponse {
  count: number;
}

export interface NotificationStatistics {
  total: number;
  unread: number;
  read: number;
  pending: number;
  sent: number;
  failed: number;
}