// ============================================================================
// SERVICE - ANALYTICS
// ============================================================================
// services/analytics.service.ts

import { apiClient } from '@/lib/api-client';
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
} from '@/types/analytics';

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
    const response = await apiClient.get<DashboardStats>('/analytics/dashboard');
    return response.data;
  }

  async getSalesReport(days: number = 30): Promise<SalesReportItem[]> {
    const response = await apiClient.get<SalesReportItem[]>('/analytics/sales', {
      params: { days },
    });
    return response.data;
  }

  async getTopProducts(limit: number = 10): Promise<TopProduct[]> {
    const response = await apiClient.get<TopProduct[]>('/analytics/top-products', {
      params: { limit },
    });
    return response.data;
  }

  async getManagerStats(): Promise<ManagerStats[]> {
    const response = await apiClient.get<ManagerStats[]>('/analytics/managers');
    return response.data;
  }

  // ==================== MANAGER DASHBOARD ====================

  async getManagerDashboard(
    managerId: string,
    from?: string,
    to?: string
  ): Promise<ManagerDashboardStats> {
    const params: Record<string, unknown> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    
    const response = await apiClient.get<ManagerDashboardStats>(
      `/analytics/manager/dashboard/${managerId}`,
      { params }
    );
    return response.data;
  }

  async getManagerRevenueCalculation(
    managerId: string,
    from?: string,
    to?: string
  ): Promise<RevenueCalculation> {
    const params: Record<string, unknown> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    
    const response = await apiClient.get<RevenueCalculation>(
      `/analytics/manager/revenue/${managerId}`,
      { params }
    );
    return response.data;
  }

  async getManagerDashboardComparison(params: ManagerComparisonParams): Promise<ManagerDashboardComparison> {
    const { managerId, interval, from, to } = params;
    const queryParams: Record<string, unknown> = {};
    if (interval) queryParams.interval = interval;
    if (from) queryParams.from = from;
    if (to) queryParams.to = to;
    
    const response = await apiClient.get<ManagerDashboardComparison>(
      `/analytics/manager/comparison/${managerId}`,
      { params: queryParams }
    );
    return response.data;
  }

  // ==================== COMMISSIONS ====================

  async getManagerCommissions(managerId: string, period?: string): Promise<CommissionListResponse> {
    const params: Record<string, unknown> = {};
    if (period) params.period = period;
    
    const response = await apiClient.get<CommissionListResponse>(
      `/analytics/manager/commissions/${managerId}`,
      { params }
    );
    return response.data;
  }

  async getAllCommissions(managerId?: string): Promise<CommissionListResponse> {
    const params: Record<string, unknown> = {};
    if (managerId) params.managerId = managerId;
    
    const response = await apiClient.get<CommissionListResponse>('/analytics/commissions', { params });
    return response.data;
  }

  // ==================== EXPORT ====================

  async exportManagerData(
    managerId: string,
    format: 'PDF' | 'CSV',
    from?: string,
    to?: string
  ): Promise<{ jobId: string }> {
    const params: Record<string, unknown> = { format };
    if (from) params.from = from;
    if (to) params.to = to;
    
    const response = await apiClient.post<{ jobId: string }>(
      `/analytics/manager/export/${managerId}`,
      {},
      { params }
    );
    return response.data;
  }
}

export const analyticsService = AnalyticsService.getInstance();