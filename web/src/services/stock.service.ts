/**
 * Service de gestion du stock
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse } from '@/src/types/auth.types';
import {
  StockMovementResponse,
  StockMovementListResponse,
  StockAlertResponse,
  StockAlertListResponse,
  StockMovementData,
  StockAdjustmentData,
  StockAlertConfigData,
  StockHistoryQuery,
  StockAlertQuery,
  StockStats,
  StockAvailability,
  BatchStockCheck,
} from '@/src/types/stock.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class StockService {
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
  // Stock Movements
  // ============================================================================

  async addStock(
    productId: string,
    data: StockMovementData
  ): Promise<ApiResponse<StockMovementResponse>> {
    return this.httpRequest<StockMovementResponse>(`/stock/add/${productId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async removeStock(
    productId: string,
    data: StockMovementData
  ): Promise<ApiResponse<StockMovementResponse>> {
    return this.httpRequest<StockMovementResponse>(
      `/stock/remove/${productId}`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  }

  async adjustStock(
    productId: string,
    data: StockAdjustmentData
  ): Promise<ApiResponse<StockMovementResponse>> {
    return this.httpRequest<StockMovementResponse>(
      `/stock/adjust/${productId}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
  }

  // ============================================================================
  // Stock History
  // ============================================================================

  async getMovementHistory(
    query?: StockHistoryQuery
  ): Promise<ApiResponse<StockMovementListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<StockMovementListResponse>(
      `/stock/history?${queryParams}`
    );
  }

  async getProductMovementHistory(
    productId: string,
    query?: Omit<StockHistoryQuery, 'productId'>
  ): Promise<ApiResponse<StockMovementListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<StockMovementListResponse>(
      `/stock/history/${productId}?${queryParams}`
    );
  }

  // ============================================================================
  // Stock Alerts
  // ============================================================================

  async getStockAlerts(
    query?: StockAlertQuery
  ): Promise<ApiResponse<StockAlertListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<StockAlertListResponse>(
      `/stock/alerts?${queryParams}`
    );
  }

  async resolveAlert(
    alertId: string
  ): Promise<ApiResponse<StockAlertResponse>> {
    return this.httpRequest<StockAlertResponse>(
      `/stock/alerts/${alertId}/resolve`,
      {
        method: 'PUT',
      }
    );
  }

  async batchResolveAlerts(): Promise<ApiResponse<{ count: number }>> {
    return this.httpRequest<{ count: number }>('/stock/alerts/batch-resolve', {
      method: 'POST',
    });
  }

  // ============================================================================
  // Restocking Suggestions
  // ============================================================================

  async getRestockingSuggestions(): Promise<ApiResponse<any[]>> {
    return this.httpRequest<any[]>('/stock/suggestions/restocking');
  }

  // ============================================================================
  // Rolling Inventory
  // ============================================================================

  async getRollingInventoryList(
    category?: 'A' | 'B' | 'C',
    limit?: number
  ): Promise<ApiResponse<any[]>> {
    const queryParams = new URLSearchParams({
      ...(category && { category }),
      ...(limit && { limit: String(limit) }),
    }).toString();
    return this.httpRequest<any[]>(
      `/stock/inventory/rolling${queryParams ? `?${queryParams}` : ''}`
    );
  }

  // ============================================================================
  // Critical Stock View
  // ============================================================================

  async getCriticalStockView(): Promise<ApiResponse<any[]>> {
    return this.httpRequest<any[]>('/stock/critical-view');
  }

  // ============================================================================
  // Alert Configuration (Manager)
  // ============================================================================

  async getAlertConfig(): Promise<ApiResponse<StockAlertConfigData>> {
    return this.httpRequest<StockAlertConfigData>('/stock/alerts/config');
  }

  async updateAlertConfig(
    data: StockAlertConfigData
  ): Promise<ApiResponse<StockAlertConfigData>> {
    return this.httpRequest<StockAlertConfigData>('/stock/alerts/config', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Stock Statistics
  // ============================================================================

  async getStockStats(): Promise<ApiResponse<StockStats>> {
    return this.httpRequest<StockStats>('/stock/stats');
  }

  // ============================================================================
  // Stock Availability Check
  // ============================================================================

  async checkStockAvailability(
    productId: string,
    quantity: number
  ): Promise<ApiResponse<StockAvailability>> {
    const params = quantity ? `?quantity=${quantity}` : '';
    return this.httpRequest<StockAvailability>(
      `/stock/availability/${productId}${params}`
    );
  }

  async batchCheckStockAvailability(
    checks: Array<{ productId: string; quantity: number }>
  ): Promise<ApiResponse<BatchStockCheck>> {
    return this.httpRequest<BatchStockCheck>('/stock/availability/batch', {
      method: 'POST',
      body: JSON.stringify({ checks }),
    });
  }
}

export const stockService = new StockService();
