import { useCallback } from "react";
import { useWebSocket } from "./useWebSocket";
import {
  SalesReportPayload,
  TopProductsPayload,
  salesReportPayloadSchema,
  topProductsPayloadSchema,
} from "@/src/validators/websocket";
import { DashboardStatsUpdatedEvent } from "@/src/types/websocket.types";

/**
 * Hook spécialisé pour les opérations WebSocket sur les analytics
 */
export const useAnalyticsWebSocket = () => {
  const { emit, on, isConnected, joinAnalyticsNamespace } = useWebSocket();

  /**
   * Rejoindre le namespace des analytics
   */
  const joinAnalytics = useCallback(() => {
    if (isConnected) {
      joinAnalyticsNamespace();
    }
  }, [isConnected, joinAnalyticsNamespace]);

  /**
   * Obtenir les statistiques du dashboard
   */
  const getDashboardStats = useCallback(() => {
    emit("getDashboardStats");
  }, [emit]);

  /**
   * Obtenir le rapport de ventes
   */
  const getSalesReport = useCallback(
    (payload?: SalesReportPayload) => {
      const validated = payload ? salesReportPayloadSchema.parse(payload) : {};
      emit("getSalesReport", validated);
    },
    [emit],
  );

  /**
   * Obtenir les top produits
   */
  const getTopProducts = useCallback(
    (payload?: TopProductsPayload) => {
      const validated = payload ? topProductsPayloadSchema.parse(payload) : {};
      emit("getTopProducts", validated);
    },
    [emit],
  );

  /**
   * Obtenir les statistiques des managers
   */
  const getManagerStats = useCallback(() => {
    emit("getManagerStats");
  }, [emit]);

  /**
   * S'abonner aux mises à jour du dashboard
   */
  const onDashboardStatsUpdated = useCallback(
    (callback: (event: DashboardStatsUpdatedEvent) => void) => {
      return on("dashboardStatsUpdated", callback as (event: unknown) => void);
    },
    [on],
  );

  return {
    // État
    isConnected,

    // Actions
    joinAnalytics,
    getDashboardStats,
    getSalesReport,
    getTopProducts,
    getManagerStats,

    // Écouteurs d'événements
    onDashboardStatsUpdated,
  };
};
