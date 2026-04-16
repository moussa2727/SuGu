/**
 * Store Zustand pour la gestion des analytics/statistiques
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  DashboardStats,
  SalesReport,
  TopProduct,
  ManagerStats,
} from "@/src/types/analytics.types";

interface AnalyticsState {
  // Données
  dashboard: DashboardStats | null;
  salesReport: SalesReport[];
  topProducts: TopProduct[];
  managerStats: ManagerStats[];

  // État
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;

  // Actions
  setDashboard: (data: DashboardStats) => void;
  setSalesReport: (data: SalesReport[]) => void;
  setTopProducts: (data: TopProduct[]) => void;
  setManagerStats: (data: ManagerStats[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  dashboard: null,
  salesReport: [],
  topProducts: [],
  managerStats: [],
  isLoading: false,
  error: null,
  lastUpdated: null,
};

export const useAnalyticsStore = create<AnalyticsState>()(
  persist(
    (set) => ({
      ...initialState,

      setDashboard: (data) =>
        set({
          dashboard: data,
          lastUpdated: new Date().toISOString(),
        }),

      setSalesReport: (data) =>
        set({
          salesReport: data,
          lastUpdated: new Date().toISOString(),
        }),

      setTopProducts: (data) =>
        set({
          topProducts: data,
          lastUpdated: new Date().toISOString(),
        }),

      setManagerStats: (data) =>
        set({
          managerStats: data,
          lastUpdated: new Date().toISOString(),
        }),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: "analytics-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Ne persister que les données essentielles
        dashboard: state.dashboard,
        salesReport: state.salesReport,
        topProducts: state.topProducts,
        managerStats: state.managerStats,
        lastUpdated: state.lastUpdated,
      }),
    },
  ),
);

// Hook helper pour accéder au store
export function useAnalyticsStoreHook() {
  const store = useAnalyticsStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasDashboardData: !!store.dashboard,
    hasSalesReport: store.salesReport.length > 0,
    hasTopProducts: store.topProducts.length > 0,
    hasManagerStats: store.managerStats.length > 0,

    // Totaux calculés
    totalRevenue: store.dashboard?.revenue.thisMonth || 0,
    totalOrders: store.dashboard?.orders.total || 0,
    totalUsers: store.dashboard?.users.total || 0,
    totalProducts: store.dashboard?.products.total || 0,
  };
}
