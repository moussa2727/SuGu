// services/stock.service.ts (Corrigé)
// ============================================================================

import { apiClient } from '@/lib/api-client';
import type {
  StockMovement,
  StockMovementData,
  StockAdjustmentData,
  StockAlert,
  StockAlertConfig,
  StockAlertConfigData,
  StockStats,
  RestockingSuggestion,
  RollingInventoryResponse,
  CriticalStockResponse,
  AvailabilityCheck,
  StockHistoryResponse,
  StockAlertResponse,
  StockHistoryQuery,
  StockAlertQuery,
} from '@/types/stock';

class StockService {
  private static instance: StockService;

  static getInstance(): StockService {
    if (!StockService.instance) {
      StockService.instance = new StockService();
    }
    return StockService.instance;
  }

  // ==================== MOUVEMENTS DE STOCK ====================

  async addStock(productId: string, data: StockMovementData): Promise<{ product: unknown; movement: StockMovement; alert?: StockAlert }> {
    const response = await apiClient.post<{ product: unknown; movement: StockMovement; alert?: StockAlert }>(
      `/stock/add/${productId}`,
      data
    );
    return response.data;
  }

  async removeStock(productId: string, data: StockMovementData): Promise<{ product: unknown; movement: StockMovement; alert?: StockAlert }> {
    const response = await apiClient.post<{ product: unknown; movement: StockMovement; alert?: StockAlert }>(
      `/stock/remove/${productId}`,
      data
    );
    return response.data;
  }

  async adjustStock(productId: string, data: StockAdjustmentData): Promise<{ product: unknown; movement: StockMovement; alert: StockAlert | null }> {
    const response = await apiClient.put<{ product: unknown; movement: StockMovement; alert: StockAlert | null }>(
      `/stock/adjust/${productId}`,
      data
    );
    return response.data;
  }

  // ==================== HISTORIQUE ====================

  async getMovementHistory(query?: StockHistoryQuery): Promise<StockHistoryResponse> {
    const queryParams: Record<string, unknown> = {};
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    const response = await apiClient.get<StockHistoryResponse>('/stock/history', { params: queryParams });
    return response.data;
  }

  async getProductHistory(productId: string, query?: Omit<StockHistoryQuery, 'productId'>): Promise<StockHistoryResponse> {
    const queryParams: Record<string, unknown> = {};
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    const response = await apiClient.get<StockHistoryResponse>(`/stock/history/${productId}`, { params: queryParams });
    return response.data;
  }

  // ==================== ALERTES ====================

  async getStockAlerts(query?: StockAlertQuery): Promise<StockAlertResponse> {
    const queryParams: Record<string, unknown> = {};
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    const response = await apiClient.get<StockAlertResponse>('/stock/alerts', { params: queryParams });
    return response.data;
  }

  async resolveAlert(alertId: string): Promise<StockAlert> {
    const response = await apiClient.put<StockAlert>(`/stock/alerts/${alertId}/resolve`, {});
    return response.data;
  }

  async batchResolveAlerts(): Promise<{ resolved: number }> {
    const response = await apiClient.post<{ resolved: number }>('/stock/alerts/batch-resolve', {});
    return response.data;
  }

  // ==================== CONFIGURATION ====================

  async getAlertConfig(): Promise<StockAlertConfig> {
    const response = await apiClient.get<StockAlertConfig>('/stock/alerts/config');
    return response.data;
  }

  async updateAlertConfig(data: StockAlertConfigData): Promise<StockAlertConfig> {
    const response = await apiClient.put<StockAlertConfig>('/stock/alerts/config', data);
    return response.data;
  }

  // ==================== SUGGESTIONS & STATS ====================

  async getRestockingSuggestions(): Promise<RestockingSuggestion[]> {
    const response = await apiClient.get<RestockingSuggestion[]>('/stock/suggestions/restocking');
    return response.data;
  }

  async getRollingInventory(category?: 'A' | 'B' | 'C', limit?: number): Promise<RollingInventoryResponse> {
    const queryParams: Record<string, unknown> = {};
    if (category) queryParams.category = category;
    if (limit) queryParams.limit = limit;
    const response = await apiClient.get<RollingInventoryResponse>('/stock/inventory/rolling', { params: queryParams });
    return response.data;
  }

  async getCriticalStockView(): Promise<CriticalStockResponse> {
    const response = await apiClient.get<CriticalStockResponse>('/stock/critical-view');
    return response.data;
  }

  async getStockStats(): Promise<StockStats> {
    const response = await apiClient.get<StockStats>('/stock/stats');
    return response.data;
  }

  // ==================== DISPONIBILITÉ ====================

  async checkAvailability(productId: string, quantity: number = 1): Promise<AvailabilityCheck> {
    const response = await apiClient.get<AvailabilityCheck>(`/stock/availability/${productId}`, {
      params: { quantity },
    });
    return response.data;
  }

  async batchCheckAvailability(checks: Array<{ productId: string; quantity: number }>): Promise<AvailabilityCheck[]> {
    const response = await apiClient.post<AvailabilityCheck[]>('/stock/availability/batch', { checks });
    return response.data;
  }
}

export const stockService = StockService.getInstance();