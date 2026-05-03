/**
 * Service de gestion des queues (file d'attente)
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse } from '@/src/types/auth.types';
import {
  QueueStatsResponse,
  QueueName,
  QueueStatistics,
  QueueManagementResponse,
} from '@/src/types/queue-admin.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class QueueService {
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
  // Queue Management
  // ============================================================================

  async getQueueStats(): Promise<ApiResponse<QueueStatistics[]>> {
    return this.httpRequest<QueueStatistics[]>('/queue/all');
  }

  async getQueueStatsByName(
    queueName: QueueName
  ): Promise<ApiResponse<QueueStatistics>> {
    return this.httpRequest<QueueStatistics>(`/queue/${queueName}`);
  }

  async pauseQueue(
    queueName: QueueName
  ): Promise<ApiResponse<QueueManagementResponse>> {
    return this.httpRequest<QueueManagementResponse>(
      `/queue/${queueName}/pause`,
      {
        method: 'POST',
      }
    );
  }

  async resumeQueue(
    queueName: QueueName
  ): Promise<ApiResponse<QueueManagementResponse>> {
    return this.httpRequest<QueueManagementResponse>(
      `/queue/${queueName}/resume`,
      {
        method: 'POST',
      }
    );
  }

  async cleanQueue(
    queueName: QueueName
  ): Promise<ApiResponse<QueueManagementResponse>> {
    return this.httpRequest<QueueManagementResponse>(
      `/queue/${queueName}/clean`,
      {
        method: 'DELETE',
      }
    );
  }
}

export const queueService = new QueueService();
