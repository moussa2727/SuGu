// ============================================================================
// HOOK - ANALYTICS
// ============================================================================
// hooks/useAnalytics.ts

import { useAnalyticsStore } from '@/stores/analytics.store';
import { useCallback } from 'react';
import type { ManagerComparisonParams } from '@/types/analytics';

export const useAnalytics = () => {
  const {
    // State
    dashboardStats,
    salesReport,
    topProducts,
    managerStats,
    managerDashboard,
    commissions,
    commissionsSummary,
    comparisonData,
    revenueCalculation,
    isLoading,
    error,
    salesDays,
    topProductsLimit,
    // Actions - Global
    fetchDashboardStats,
    fetchSalesReport,
    fetchTopProducts,
    fetchManagerStats,
    // Actions - Manager
    fetchManagerDashboard,
    fetchManagerRevenueCalculation,
    fetchManagerComparison,
    // Actions - Commissions
    fetchManagerCommissions,
    fetchAllCommissions,
    // Actions - Export
    exportManagerData,
    // Utils
    setSalesDays,
    setTopProductsLimit,
    clearError,
    reset,
  } = useAnalyticsStore();

  const handleFetchSalesReport = useCallback(async (days?: number) => {
    await fetchSalesReport(days);
  }, [fetchSalesReport]);

  const handleFetchTopProducts = useCallback(async (limit?: number) => {
    await fetchTopProducts(limit);
  }, [fetchTopProducts]);

  const handleFetchManagerDashboard = useCallback(async (
    managerId: string,
    from?: string,
    to?: string
  ) => {
    await fetchManagerDashboard(managerId, from, to);
  }, [fetchManagerDashboard]);

  const handleFetchManagerComparison = useCallback(async (params: ManagerComparisonParams) => {
    await fetchManagerComparison(params);
  }, [fetchManagerComparison]);

  const handleFetchManagerCommissions = useCallback(async (managerId: string, period?: string) => {
    await fetchManagerCommissions(managerId, period);
  }, [fetchManagerCommissions]);

  const handleExportManagerData = useCallback(async (
    managerId: string,
    format: 'PDF' | 'CSV',
    from?: string,
    to?: string
  ) => {
    return await exportManagerData(managerId, format, from, to);
  }, [exportManagerData]);

  return {
    // State
    dashboardStats,
    salesReport,
    topProducts,
    managerStats,
    managerDashboard,
    commissions,
    commissionsSummary,
    comparisonData,
    revenueCalculation,
    isLoading,
    error,
    salesDays,
    topProductsLimit,
    // Actions - Global
    fetchDashboardStats,
    fetchSalesReport: handleFetchSalesReport,
    fetchTopProducts: handleFetchTopProducts,
    fetchManagerStats,
    // Actions - Manager
    fetchManagerDashboard: handleFetchManagerDashboard,
    fetchManagerRevenueCalculation,
    fetchManagerComparison: handleFetchManagerComparison,
    // Actions - Commissions
    fetchManagerCommissions: handleFetchManagerCommissions,
    fetchAllCommissions,
    // Actions - Export
    exportManagerData: handleExportManagerData,
    // Utils
    setSalesDays,
    setTopProductsLimit,
    clearError,
    reset,
  };
};