// stores/stock.store.ts
import { stockService } from "@/src/services/stock.service";
import type {
  StockMovement,
  StockAlert,
  StockAlertConfig,
  StockStats,
  RestockingSuggestion,
  RollingInventoryResponse,
  CriticalStockResponse,
  AvailabilityCheck,
  StockMovementData,
  StockAdjustmentData,
  StockAlertConfigData,
  StockHistoryQuery,
  StockAlertQuery,
} from "@/src/types/stock";
import { create } from "zustand";

interface StockStoreState {
  // State
  movements: StockMovement[];
  alerts: StockAlert[];
  alertConfig: StockAlertConfig | null;
  stats: StockStats | null;
  restockingSuggestions: RestockingSuggestion[];
  rollingInventory: RollingInventoryResponse | null;
  criticalStock: CriticalStockResponse | null;
  availability: AvailabilityCheck | null;
  historyMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } | null;
  alertsMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } | null;
  isLoading: boolean;
  error: string | null;

  // Actions - Mouvements
  addStock: (productId: string, data: StockMovementData) => Promise<unknown>;
  removeStock: (productId: string, data: StockMovementData) => Promise<unknown>;
  adjustStock: (
    productId: string,
    data: StockAdjustmentData,
  ) => Promise<unknown>;

  // Actions - Historique
  fetchMovementHistory: (query?: StockHistoryQuery) => Promise<void>;
  fetchProductHistory: (
    productId: string,
    query?: Omit<StockHistoryQuery, "productId">,
  ) => Promise<void>;

  // Actions - Alertes
  fetchStockAlerts: (query?: StockAlertQuery) => Promise<void>;
  resolveAlert: (alertId: string) => Promise<StockAlert | null>;
  batchResolveAlerts: () => Promise<{ resolved: number } | null>;

  // Actions - Configuration
  fetchAlertConfig: () => Promise<void>;
  updateAlertConfig: (
    data: StockAlertConfigData,
  ) => Promise<StockAlertConfig | null>;

  // Actions - Suggestions & Stats
  fetchRestockingSuggestions: () => Promise<void>;
  fetchRollingInventory: (
    category?: "A" | "B" | "C",
    limit?: number,
  ) => Promise<void>;
  fetchCriticalStockView: () => Promise<void>;
  fetchStockStats: () => Promise<void>;

  // Actions - Disponibilité
  checkAvailability: (
    productId: string,
    quantity?: number,
  ) => Promise<AvailabilityCheck | null>;

  // Utils
  clearError: () => void;
  reset: () => void;

  /** WebSocket (WsProvider) */
  handleStockAlertsRefresh: () => void;
  handleStockMovementRefresh: () => void;
  handleStockCriticalRefresh: () => void;
}

const initialState = {
  movements: [],
  alerts: [],
  alertConfig: null,
  stats: null,
  restockingSuggestions: [],
  rollingInventory: null,
  criticalStock: null,
  availability: null,
  historyMeta: null,
  alertsMeta: null,
  isLoading: false,
  error: null,
};

export const useStockStore = create<StockStoreState>((set, get) => ({
  ...initialState,

  // ==================== MOUVEMENTS ====================

  addStock: async (productId, data) => {
    set({ isLoading: true, error: null });
    try {
      const result = await stockService.addStock(productId, data);
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  removeStock: async (productId, data) => {
    set({ isLoading: true, error: null });
    try {
      const result = await stockService.removeStock(productId, data);
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  adjustStock: async (productId, data) => {
    set({ isLoading: true, error: null });
    try {
      const result = await stockService.adjustStock(productId, data);
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== HISTORIQUE ====================

  fetchMovementHistory: async (query) => {
    set({ isLoading: true, error: null });
    try {
      const response = await stockService.getMovementHistory(query);
      set({
        movements: response.data,
        historyMeta: response.meta,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchProductHistory: async (productId, query) => {
    set({ isLoading: true, error: null });
    try {
      const response = await stockService.getProductHistory(productId, query);
      set({
        movements: response.data,
        historyMeta: response.meta,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== ALERTES ====================

  fetchStockAlerts: async (query) => {
    set({ isLoading: true, error: null });
    try {
      const response = await stockService.getStockAlerts(query);
      set({
        alerts: response.data,
        alertsMeta: response.meta,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  resolveAlert: async (alertId) => {
    set({ isLoading: true, error: null });
    try {
      const alert = await stockService.resolveAlert(alertId);
      const { alerts } = get();
      set({
        alerts: alerts.map((a) => (a.id === alertId ? alert : a)),
        isLoading: false,
      });
      return alert;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  batchResolveAlerts: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await stockService.batchResolveAlerts();
      await get().fetchStockAlerts();
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== CONFIGURATION ====================

  fetchAlertConfig: async () => {
    set({ isLoading: true, error: null });
    try {
      const config = await stockService.getAlertConfig();
      set({ alertConfig: config, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  updateAlertConfig: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const config = await stockService.updateAlertConfig(data);
      set({ alertConfig: config, isLoading: false });
      return config;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== SUGGESTIONS & STATS ====================

  fetchRestockingSuggestions: async () => {
    set({ isLoading: true, error: null });
    try {
      const suggestions = await stockService.getRestockingSuggestions();
      set({ restockingSuggestions: suggestions, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchRollingInventory: async (category, limit) => {
    set({ isLoading: true, error: null });
    try {
      const inventory = await stockService.getRollingInventory(category, limit);
      set({ rollingInventory: inventory, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchCriticalStockView: async () => {
    set({ isLoading: true, error: null });
    try {
      const critical = await stockService.getCriticalStockView();
      set({ criticalStock: critical, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchStockStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const stats = await stockService.getStockStats();
      set({ stats: stats, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== DISPONIBILITÉ ====================

  checkAvailability: async (productId, quantity = 1) => {
    set({ isLoading: true, error: null });
    try {
      const result = await stockService.checkAvailability(productId, quantity);
      set({ availability: result, isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== UTILS ====================

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },

  handleStockAlertsRefresh: () => {
    void get().fetchStockAlerts();
    void get().fetchStockStats();
  },

  handleStockMovementRefresh: () => {
    void get().fetchMovementHistory();
  },

  handleStockCriticalRefresh: () => {
    void get().fetchCriticalStockView();
    void get().fetchStockAlerts();
  },
}));
