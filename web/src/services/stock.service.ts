// services/stock.service.ts (Corrigé)
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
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
} from "@/src/types/stock";

class StockService {
  private static instance: StockService;

  static getInstance(): StockService {
    if (!StockService.instance) {
      StockService.instance = new StockService();
    }
    return StockService.instance;
  }

  // ==================== MOUVEMENTS DE STOCK ====================

  async addStock(
    productId: string,
    data: StockMovementData,
  ): Promise<{
    product: unknown;
    movement: StockMovement;
    alert?: StockAlert;
  }> {
    return apiClient.post<{
      product: unknown;
      movement: StockMovement;
      alert?: StockAlert;
    }>(`/stock/add/${productId}`, data);
  }

  async removeStock(
    productId: string,
    data: StockMovementData,
  ): Promise<{
    product: unknown;
    movement: StockMovement;
    alert?: StockAlert;
  }> {
    return apiClient.post<{
      product: unknown;
      movement: StockMovement;
      alert?: StockAlert;
    }>(`/stock/remove/${productId}`, data);
  }

  async adjustStock(
    productId: string,
    data: StockAdjustmentData,
  ): Promise<{
    product: unknown;
    movement: StockMovement;
    alert: StockAlert | null;
  }> {
    return apiClient.put<{
      product: unknown;
      movement: StockMovement;
      alert: StockAlert | null;
    }>(`/stock/adjust/${productId}`, data);
  }

  // ==================== HISTORIQUE ====================

  async getMovementHistory(
    query?: StockHistoryQuery,
  ): Promise<StockHistoryResponse> {
    const queryParams: Record<string, unknown> = {};
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    return apiClient.get<StockHistoryResponse>("/stock/history", {
      params: queryParams,
    });
  }

  async getProductHistory(
    productId: string,
    query?: Omit<StockHistoryQuery, "productId">,
  ): Promise<StockHistoryResponse> {
    const queryParams: Record<string, unknown> = {};
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    return apiClient.get<StockHistoryResponse>(`/stock/history/${productId}`, {
      params: queryParams,
    });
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
    return apiClient.get<StockAlertResponse>("/stock/alerts", {
      params: queryParams,
    });
  }

  async resolveAlert(alertId: string): Promise<StockAlert> {
    return apiClient.put<StockAlert>(`/stock/alerts/${alertId}/resolve`, {});
  }

  async batchResolveAlerts(): Promise<{ resolved: number }> {
    return apiClient.post<{ resolved: number }>(
      "/stock/alerts/batch-resolve",
      {},
    );
  }

  // ==================== CONFIGURATION ====================

  async getAlertConfig(): Promise<StockAlertConfig> {
    return apiClient.get<StockAlertConfig>("/stock/alerts/config");
  }

  async updateAlertConfig(
    data: StockAlertConfigData,
  ): Promise<StockAlertConfig> {
    return apiClient.put<StockAlertConfig>("/stock/alerts/config", data);
  }

  // ==================== SUGGESTIONS & STATS ====================

  async getRestockingSuggestions(): Promise<RestockingSuggestion[]> {
    return apiClient.get<RestockingSuggestion[]>(
      "/stock/suggestions/restocking",
    );
  }

  async getRollingInventory(
    category?: "A" | "B" | "C",
    limit?: number,
  ): Promise<RollingInventoryResponse> {
    const queryParams: Record<string, unknown> = {};
    if (category) queryParams.category = category;
    if (limit) queryParams.limit = limit;
    return apiClient.get<RollingInventoryResponse>("/stock/inventory/rolling", {
      params: queryParams,
    });
  }

  async getCriticalStockView(): Promise<CriticalStockResponse> {
    return apiClient.get<CriticalStockResponse>("/stock/critical-view");
  }

  async getStockStats(): Promise<StockStats> {
    return apiClient.get<StockStats>("/stock/stats");
  }

  // ==================== DISPONIBILITÉ ====================

  async checkAvailability(
    productId: string,
    quantity: number = 1,
  ): Promise<AvailabilityCheck> {
    return apiClient.get<AvailabilityCheck>(
      `/stock/availability/${productId}`,
      {
        params: { quantity },
      },
    );
  }

  async batchCheckAvailability(
    checks: Array<{ productId: string; quantity: number }>,
  ): Promise<AvailabilityCheck[]> {
    return apiClient.post<AvailabilityCheck[]>(
      "/stock/availability/batch",
      checks,
    );
  }
}

export const stockService = StockService.getInstance();
