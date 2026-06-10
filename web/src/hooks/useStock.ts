// hooks/useStock.ts
import { useCallback, useEffect } from "react";
import { useStockStore } from "@/src/stores/stock.store";
import type {
  StockMovementData,
  StockAdjustmentData,
  StockAlertConfigData,
  StockHistoryQuery,
  StockAlertQuery,
} from "@/src/types/stock";
import { useAuth } from "./useAuth";
import { useStockWs } from "./useWs";

export const useStock = () => {
  const { user } = useAuth();
  const {
    movements,
    alerts,
    alertConfig,
    stats,
    restockingSuggestions,
    rollingInventory,
    criticalStock,
    availability,
    historyMeta,
    alertsMeta,
    isLoading,
    error,
    addStock,
    removeStock,
    adjustStock,
    fetchMovementHistory,
    fetchProductHistory,
    fetchStockAlerts,
    resolveAlert,
    batchResolveAlerts,
    fetchAlertConfig,
    updateAlertConfig,
    fetchRestockingSuggestions,
    fetchRollingInventory,
    fetchCriticalStockView,
    fetchStockStats,
    checkAvailability,
    clearError,
    reset,
  } = useStockStore();

  const { isConnected } = useStockWs();

  // Charger les alertes et stats au montage si manager/admin
  useEffect(() => {
    if ((user?.role === "MANAGER" || user?.role === "ADMIN") && isConnected) {
      fetchStockAlerts();
      fetchStockStats();
    }
  }, [user, isConnected, fetchStockAlerts, fetchStockStats]);

  // WS : WsProvider → stock.store

  const handleAddStock = useCallback(
    async (productId: string, data: StockMovementData) => {
      return await addStock(productId, data);
    },
    [addStock],
  );

  const handleRemoveStock = useCallback(
    async (productId: string, data: StockMovementData) => {
      return await removeStock(productId, data);
    },
    [removeStock],
  );

  const handleAdjustStock = useCallback(
    async (productId: string, data: StockAdjustmentData) => {
      return await adjustStock(productId, data);
    },
    [adjustStock],
  );

  const handleFetchMovementHistory = useCallback(
    async (query?: StockHistoryQuery) => {
      await fetchMovementHistory(query);
    },
    [fetchMovementHistory],
  );

  const handleFetchProductHistory = useCallback(
    async (productId: string, query?: Omit<StockHistoryQuery, "productId">) => {
      await fetchProductHistory(productId, query);
    },
    [fetchProductHistory],
  );

  const handleFetchStockAlerts = useCallback(
    async (query?: StockAlertQuery) => {
      await fetchStockAlerts(query);
    },
    [fetchStockAlerts],
  );

  const handleResolveAlert = useCallback(
    async (alertId: string) => {
      return await resolveAlert(alertId);
    },
    [resolveAlert],
  );

  const handleUpdateAlertConfig = useCallback(
    async (data: StockAlertConfigData) => {
      return await updateAlertConfig(data);
    },
    [updateAlertConfig],
  );

  const handleCheckAvailability = useCallback(
    async (productId: string, quantity?: number) => {
      return await checkAvailability(productId, quantity);
    },
    [checkAvailability],
  );

  return {
    // State
    movements,
    alerts,
    alertConfig,
    stats,
    restockingSuggestions,
    rollingInventory,
    criticalStock,
    availability,
    historyMeta,
    alertsMeta,
    isLoading,
    error,
    // Mouvements
    addStock: handleAddStock,
    removeStock: handleRemoveStock,
    adjustStock: handleAdjustStock,
    // Historique
    fetchMovementHistory: handleFetchMovementHistory,
    fetchProductHistory: handleFetchProductHistory,
    // Alertes
    fetchStockAlerts: handleFetchStockAlerts,
    resolveAlert: handleResolveAlert,
    batchResolveAlerts,
    // Configuration
    fetchAlertConfig,
    updateAlertConfig: handleUpdateAlertConfig,
    // Suggestions & Stats
    fetchRestockingSuggestions,
    fetchRollingInventory,
    fetchCriticalStockView,
    fetchStockStats,
    // Disponibilité
    checkAvailability: handleCheckAvailability,
    // Utils
    clearError,
    reset,
  };
};
