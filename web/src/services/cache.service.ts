/**
 * Service de gestion du cache
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse } from '@/src/types/auth.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class CacheService {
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
  // Health Check
  // ============================================================================

  async getCacheHealth(): Promise<
    ApiResponse<{
      cache: { connected: boolean; memory?: string; keys?: number };
      warming: { isWarmingUp: boolean; configsCount: number };
      circuits: {
        total: number;
        healthy: number;
        open: number;
        halfOpen: number;
      };
      timestamp: string;
    }>
  > {
    return this.httpRequest('/cache/health');
  }

  // ============================================================================
  // Circuit Breakers
  // ============================================================================

  async getAllCircuits(): Promise<
    ApiResponse<{
      circuits: Array<{ key: string; state: string }>;
      stats: { total: number; healthy: number; open: number; halfOpen: number };
      timestamp: string;
    }>
  > {
    return this.httpRequest('/cache/circuits');
  }

  async resetCircuit(
    key: string
  ): Promise<ApiResponse<{ message: string; timestamp: string }>> {
    return this.httpRequest(`/cache/circuits/reset?key=${key}`, {
      method: 'POST',
    });
  }

  async openCircuit(
    key: string
  ): Promise<ApiResponse<{ message: string; timestamp: string }>> {
    return this.httpRequest(`/cache/circuits/open?key=${key}`, {
      method: 'POST',
    });
  }

  // ============================================================================
  // Cache Warming
  // ============================================================================

  async triggerWarming(): Promise<
    ApiResponse<{ message: string; result: unknown; timestamp: string }>
  > {
    return this.httpRequest('/cache/warming', {
      method: 'POST',
    });
  }

  async warmupKey(key: string): Promise<
    ApiResponse<{
      key: string;
      success: boolean;
      message: string;
      timestamp: string;
    }>
  > {
    return this.httpRequest(`/cache/warming/key?key=${key}`, {
      method: 'POST',
    });
  }

  async warmupUser(
    userId: string
  ): Promise<
    ApiResponse<{ userId: string; message: string; timestamp: string }>
  > {
    return this.httpRequest(`/cache/warming/user?userId=${userId}`, {
      method: 'POST',
    });
  }

  async getWarmingStatus(): Promise<
    ApiResponse<{
      isWarmingUp: boolean;
      configsCount: number;
      timestamp: string;
    }>
  > {
    return this.httpRequest('/cache/warming-status');
  }

  // ============================================================================
  // Cache Invalidation
  // ============================================================================

  async invalidateProducts(): Promise<
    ApiResponse<{ message: string; deletedCount: number; timestamp: string }>
  > {
    return this.httpRequest('/cache/invalidate/products', {
      method: 'DELETE',
    });
  }

  async invalidateOrders(): Promise<
    ApiResponse<{ message: string; deletedCount: number; timestamp: string }>
  > {
    return this.httpRequest('/cache/invalidate/orders', {
      method: 'DELETE',
    });
  }

  async invalidateUsers(): Promise<
    ApiResponse<{ message: string; deletedCount: number; timestamp: string }>
  > {
    return this.httpRequest('/cache/invalidate/users', {
      method: 'DELETE',
    });
  }

  async invalidateReviews(): Promise<
    ApiResponse<{ message: string; deletedCount: number; timestamp: string }>
  > {
    return this.httpRequest('/cache/invalidate/reviews', {
      method: 'DELETE',
    });
  }

  async invalidateCompanies(): Promise<
    ApiResponse<{ message: string; deletedCount: number; timestamp: string }>
  > {
    return this.httpRequest('/cache/invalidate/companies', {
      method: 'DELETE',
    });
  }

  async invalidateAll(): Promise<
    ApiResponse<{
      message: string;
      deletedCount: number;
      warning: string;
      timestamp: string;
    }>
  > {
    return this.httpRequest('/cache/invalidate/all', {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Cache Statistics
  // ============================================================================

  async getCacheStats(): Promise<
    ApiResponse<{
      redis: { connected: boolean; memory?: string; keys?: number };
      warming: { isWarmingUp: boolean; configsCount: number };
      circuits: {
        total: number;
        healthy: number;
        open: number;
        halfOpen: number;
        healthPercentage: number;
      };
      timestamp: string;
    }>
  > {
    return this.httpRequest('/cache/stats');
  }

  // ============================================================================
  // Emergency Reset
  // ============================================================================

  async emergencyReset(): Promise<
    ApiResponse<{
      message: string;
      actions: string[];
      warmingResult: unknown;
      timestamp: string;
    }>
  > {
    return this.httpRequest('/cache/emergency-reset', {
      method: 'POST',
    });
  }

  // ============================================================================
  // Keys Management
  // ============================================================================

  async getKeys(pattern: string): Promise<
    ApiResponse<{
      pattern: string;
      count: number;
      keys: string[];
      timestamp: string;
    }>
  > {
    return this.httpRequest(`/cache/keys/${pattern}`);
  }
}

export const cacheService = new CacheService();
