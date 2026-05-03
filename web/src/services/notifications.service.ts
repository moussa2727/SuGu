/**
 * Service de gestion des notifications
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse } from '@/src/types/auth.types';
import {
  NotificationResponse,
  NotificationListResponse,
  CreateNotificationData,
  UpdateNotificationData,
  MarkReadData,
  NotificationQuery,
  NotificationPreferences,
} from '@/src/types/notifications.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class NotificationsService {
  private getAuthHeaders() {
    const token = authService.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    // L'API_BASE_URL contient déjà /api/v1, donc on ajoute juste l'endpoint
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, {
        credentials: 'include',
        headers: this.getAuthHeaders(),
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data.message || data.error || `Erreur ${response.status}`,
            code: response.status.toString(),
            details: data,
          },
        };
      }

      return {
        success: true,
        data: data.data ?? data,
        message: data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: 'Erreur de connexion au serveur',
          code: 'NETWORK_ERROR',
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // ============================================================================
  // CRUD Operations
  // ============================================================================

  async createNotification(
    data: CreateNotificationData
  ): Promise<ApiResponse<NotificationResponse>> {
    return this.httpRequest<NotificationResponse>('/notifications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getAllNotifications(
    query?: NotificationQuery
  ): Promise<ApiResponse<NotificationListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<NotificationListResponse>(
      `/notifications?${queryParams}`
    );
  }

  async getNotificationById(
    id: string
  ): Promise<ApiResponse<NotificationResponse>> {
    return this.httpRequest<NotificationResponse>(`/notifications/${id}`);
  }

  async updateNotification(
    id: string,
    data: UpdateNotificationData
  ): Promise<ApiResponse<NotificationResponse>> {
    return this.httpRequest<NotificationResponse>(`/notifications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteNotification(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/notifications/${id}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Mark as Read
  // ============================================================================

  async markAsRead(
    id: string,
    data: { all?: boolean }
  ): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/notifications/${id}/lire`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async markAllAsRead(): Promise<ApiResponse<void>> {
    return this.httpRequest<void>('/notifications/lire-toutes', {
      method: 'PATCH',
    });
  }

  // ============================================================================
  // User Notifications
  // ============================================================================

  async getMyNotifications(
    query?: NotificationQuery
  ): Promise<ApiResponse<NotificationListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<NotificationListResponse>(
      `/notifications?${queryParams}`
    );
  }

  async getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
    return this.httpRequest('/notifications/non-lues');
  }

  // ============================================================================
  // Delete All Notifications
  // ============================================================================

  async deleteAllNotifications(): Promise<ApiResponse<void>> {
    return this.httpRequest<void>('/notifications', {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Preferences
  // ============================================================================

  async getPreferences(): Promise<ApiResponse<NotificationPreferences>> {
    return this.httpRequest<NotificationPreferences>(
      '/notifications/preferences'
    );
  }

  async updatePreferences(
    data: Partial<NotificationPreferences>
  ): Promise<ApiResponse<NotificationPreferences>> {
    return this.httpRequest<NotificationPreferences>(
      '/notifications/preferences',
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      }
    );
  }
}

export const notificationsService = new NotificationsService();
