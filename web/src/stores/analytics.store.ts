// ============================================================================
// STORE - ANALYTICS
// ============================================================================
// stores/analytics.store.ts
import { analyticsService } from "@/src/services/analytics.service";
import type {
  DashboardStats,
  SalesReportItem,
  TopProduct,
  ManagerStats,
  ManagerDashboardStats,
  Commission,
  RevenueCalculation,
  ManagerDashboardComparison,
  ManagerComparisonParams,
} from "@/src/types/analytics";
import { create } from "zustand";

interface AnalyticsStoreState {
  // State
  dashboardStats: DashboardStats | null;
  salesReport: SalesReportItem[];
  topProducts: TopProduct[];
  managerStats: ManagerStats[];
  managerDashboard: ManagerDashboardStats | null;
  commissions: Commission[];
  commissionsSummary: { totalCommissions: number; totalAmount: number };
  comparisonData: ManagerDashboardComparison | null;
  revenueCalculation: RevenueCalculation | null;

  // UI State
  isLoading: boolean;
  error: string | null;

  // Pagination / Filters
  salesDays: number;
  topProductsLimit: number;

  // Actions - Global Dashboard (ADMIN)
  fetchDashboardStats: () => Promise<void>;
  fetchSalesReport: (days?: number) => Promise<void>;
  fetchTopProducts: (limit?: number) => Promise<void>;
  fetchManagerStats: () => Promise<void>;

  // Actions - Manager Dashboard
  fetchManagerDashboard: (
    managerId: string,
    from?: string,
    to?: string,
  ) => Promise<void>;
  fetchManagerRevenueCalculation: (
    managerId: string,
    from?: string,
    to?: string,
  ) => Promise<void>;
  fetchManagerComparison: (params: ManagerComparisonParams) => Promise<void>;

  // Actions - Commissions
  fetchManagerCommissions: (
    managerId: string,
    period?: string,
  ) => Promise<void>;
  fetchAllCommissions: (managerId?: string) => Promise<void>;

  // Actions - Export
  exportManagerData: (
    managerId: string,
    format: "PDF" | "CSV",
    from?: string,
    to?: string,
  ) => Promise<string | null>;

  // Utils
  clearError: () => void;
  reset: () => void;
  setSalesDays: (days: number) => void;
  setTopProductsLimit: (limit: number) => void;

  /** WebSocket (WsProvider) */
  handleDashboardRefresh: () => void;
  handleCommissionRefresh: (managerId: string) => void;
}

const initialState = {
  dashboardStats: null,
  salesReport: [],
  topProducts: [],
  managerStats: [],
  managerDashboard: null,
  commissions: [],
  commissionsSummary: { totalCommissions: 0, totalAmount: 0 },
  comparisonData: null,
  revenueCalculation: null,
  isLoading: false,
  error: null,
  salesDays: 30,
  topProductsLimit: 10,
};

export const useAnalyticsStore = create<AnalyticsStoreState>((set, get) => ({
  ...initialState,

  // ==================== GLOBAL DASHBOARD (ADMIN) ====================

  fetchDashboardStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const stats = await analyticsService.getDashboardStats();
      set({ dashboardStats: stats, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchSalesReport: async (days) => {
    const daysToUse = days ?? get().salesDays;
    set({ isLoading: true, error: null });
    try {
      const report = await analyticsService.getSalesReport(daysToUse);
      set({ salesReport: report, salesDays: daysToUse, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchTopProducts: async (limit) => {
    const limitToUse = limit ?? get().topProductsLimit;
    set({ isLoading: true, error: null });
    try {
      const products = await analyticsService.getTopProducts(limitToUse);
      set({
        topProducts: products,
        topProductsLimit: limitToUse,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchManagerStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const stats = await analyticsService.getManagerStats();
      set({ managerStats: stats, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== MANAGER DASHBOARD ====================

  fetchManagerDashboard: async (managerId, from, to) => {
    set({ isLoading: true, error: null });
    try {
      const dashboard = await analyticsService.getManagerDashboard(
        managerId,
        from,
        to,
      );
      set({ managerDashboard: dashboard, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchManagerRevenueCalculation: async (managerId, from, to) => {
    set({ isLoading: true, error: null });
    try {
      const revenue = await analyticsService.getManagerRevenueCalculation(
        managerId,
        from,
        to,
      );
      set({ revenueCalculation: revenue, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchManagerComparison: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const comparison =
        await analyticsService.getManagerDashboardComparison(params);
      set({ comparisonData: comparison, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== COMMISSIONS ====================

  fetchManagerCommissions: async (managerId, period) => {
    set({ isLoading: true, error: null });
    try {
      const response = await analyticsService.getManagerCommissions(
        managerId,
        period,
      );
      set({
        commissions: response.commissions,
        commissionsSummary: response.summary,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchAllCommissions: async (managerId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await analyticsService.getAllCommissions(managerId);
      set({
        commissions: response.commissions,
        commissionsSummary: response.summary,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== EXPORT ====================

  exportManagerData: async (managerId, format, from, to) => {
    set({ isLoading: true, error: null });
    try {
      const result = await analyticsService.exportManagerData(
        managerId,
        format,
        from,
        to,
      );
      set({ isLoading: false });
      return result.jobId;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== UTILS ====================

  setSalesDays: (days) => {
    set({ salesDays: days });
  },

  setTopProductsLimit: (limit) => {
    set({ topProductsLimit: limit });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },

  handleDashboardRefresh: () => {
    void get().fetchDashboardStats();
    void get().fetchSalesReport();
    void get().fetchTopProducts();
  },

  handleCommissionRefresh: (managerId) => {
    void get().fetchManagerCommissions(managerId);
    if (get().commissions.length) {
      void get().fetchAllCommissions();
    }
  },
}));
