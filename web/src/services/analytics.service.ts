// ============================================================================
// SERVICE - ANALYTICS
// ============================================================================
// services/analytics.service.ts
import { apiClient } from "@/src/lib/api-client";
import type {
  DashboardStats,
  SalesReportItem,
  TopProduct,
  ManagerStats,
  ManagerDashboardStats,
  CommissionListResponse,
  RevenueCalculation,
  ManagerComparisonParams,
  ManagerDashboardComparison,
} from "@/src/types/analytics";

class AnalyticsService {
  private static instance: AnalyticsService;

  static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  // ==================== DASHBOARD GLOBAL (ADMIN) ====================

  async getDashboardStats(): Promise<DashboardStats> {
    return apiClient.get<DashboardStats>("/analytics/dashboard");
  }

  async getSalesReport(days: number = 30): Promise<SalesReportItem[]> {
    return apiClient.get<SalesReportItem[]>("/analytics/sales", {
      params: { days },
    });
  }

  async getTopProducts(limit: number = 10): Promise<TopProduct[]> {
    return apiClient.get<TopProduct[]>("/analytics/top-products", {
      params: { limit },
    });
  }

  async getManagerStats(): Promise<ManagerStats[]> {
    return apiClient.get<ManagerStats[]>("/analytics/managers");
  }

  // ==================== MANAGER DASHBOARD ====================

  async getManagerDashboard(
    managerId: string,
    from?: string,
    to?: string,
  ): Promise<ManagerDashboardStats> {
    const params: Record<string, unknown> = {};
    if (from) params.from = from;
    if (to) params.to = to;

    return apiClient.get<ManagerDashboardStats>(
      `/analytics/manager/dashboard/${managerId}`,
      { params },
    );
  }

  async getManagerRevenueCalculation(
    managerId: string,
    from?: string,
    to?: string,
  ): Promise<RevenueCalculation> {
    const params: Record<string, unknown> = {};
    if (from) params.from = from;
    if (to) params.to = to;

    return apiClient.get<RevenueCalculation>(
      `/analytics/manager/revenue/${managerId}`,
      { params },
    );
  }

  async getManagerDashboardComparison(
    params: ManagerComparisonParams,
  ): Promise<ManagerDashboardComparison> {
    const { managerId, interval, from, to } = params;
    const queryParams: Record<string, unknown> = {};
    if (interval) queryParams.interval = interval;
    if (from) queryParams.from = from;
    if (to) queryParams.to = to;

    return apiClient.get<ManagerDashboardComparison>(
      `/analytics/manager/comparison/${managerId}`,
      { params: queryParams },
    );
  }

  // ==================== COMMISSIONS ====================

  async getManagerCommissions(
    managerId: string,
    period?: string,
  ): Promise<CommissionListResponse> {
    const params: Record<string, unknown> = {};
    if (period) params.period = period;

    return apiClient.get<CommissionListResponse>(
      `/analytics/manager/commissions/${managerId}`,
      { params },
    );
  }

  async getAllCommissions(managerId?: string): Promise<CommissionListResponse> {
    const params: Record<string, unknown> = {};
    if (managerId) params.managerId = managerId;

    return apiClient.get<CommissionListResponse>("/analytics/commissions", {
      params,
    });
  }

  // ==================== EXPORT ====================

  async exportManagerData(
    managerId: string,
    format: "PDF" | "CSV",
    from?: string,
    to?: string,
  ): Promise<{ jobId: string }> {
    const params: Record<string, unknown> = { format };
    if (from) params.from = from;
    if (to) params.to = to;

    return apiClient.post<{ jobId: string }>(
      `/analytics/manager/export/${managerId}`,
      {},
      { params },
    );
  }
}

export const analyticsService = AnalyticsService.getInstance();
