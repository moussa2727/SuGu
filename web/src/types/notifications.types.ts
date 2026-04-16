/**
 * Types pour les notifications
 * Correspondance stricte avec les DTOs backend
 */

// ============================================================================
// Enums
// ============================================================================

export enum NotificationType {
  DELIVERY = "DELIVERY",
  ORDER_STATUS = "ORDER_STATUS",
  STOCK_ALERT = "STOCK_ALERT",
  SYSTEM = "SYSTEM",
  MARKETING = "MARKETING",
}

export enum NotificationChannel {
  EMAIL = "EMAIL",
  SMS = "SMS",
  PUSH = "PUSH",
  WEBHOOK = "WEBHOOK",
}

export enum NotificationStatus {
  PENDING = "PENDING",
  SENT = "SENT",
  FAILED = "FAILED",
  READ = "READ",
}

// ============================================================================
// Notification Entity & Response
// ============================================================================

export interface Notification {
  id: string;
  userId: string;
  title: string;
  content: string;
  type: NotificationType;
  channel: NotificationChannel;
  data?: Record<string, unknown>;
  status: NotificationStatus;
  readAt?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationResponse {
  id: string;
  userId: string;
  title: string;
  content: string;
  type: NotificationType;
  channel: NotificationChannel;
  data?: Record<string, unknown>;
  status: NotificationStatus;
  readAt?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  data: NotificationResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================================================
// Create/Update Data
// ============================================================================

export interface CreateNotificationData {
  userId: string;
  title: string;
  content: string;
  type: NotificationType;
  channel?: NotificationChannel;
  data?: Record<string, unknown>;
  status?: NotificationStatus;
  readAt?: string;
  sentAt?: string;
}

export interface UpdateNotificationData {
  title?: string;
  content?: string;
  type?: NotificationType;
  channel?: NotificationChannel;
  data?: Record<string, unknown>;
  status?: NotificationStatus;
  readAt?: string;
  sentAt?: string;
}

export interface MarkReadData {
  all?: boolean;
  notificationId?: string;
}

// ============================================================================
// Query & Filters
// ============================================================================

export interface NotificationQuery {
  page?: number;
  limit?: number;
  type?: NotificationType;
  channel?: NotificationChannel;
  status?: NotificationStatus;
  unreadOnly?: boolean;
}

// ============================================================================
// Preferences
// ============================================================================

export interface NotificationPreferences {
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  webhookNotifications: boolean;
  enabledTypes: NotificationType[];
  quietHours?: {
    enabled: boolean;
    start?: string;
    end?: string;
    timezone?: string;
  };
  frequency: "immediate" | "hourly" | "daily" | "weekly";
  dailyLimit?: number;
}
