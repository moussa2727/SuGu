/**
 * Service de gestion des analytics/statistiques
 * Correspondance stricte avec les endpoints backend
 */
import {
  DashboardStats,
  SalesReport,
  TopProduct,
  ManagerStats,
  ManagerDashboardStats,
  SalesReportQuery,
  TopProductsQuery,
  ManagerDashboardQuery,
  RevenueCalculation,
  ExportManagerDataRequest,
  ExportManagerDataResponse,
} from '@/src/types/analytics.types';
import { ApiResponse } from '@/src/types/auth.types';

class AnalyticsService {
  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    // Déléguer au authService pour bénéficier du refresh token mechanism
    return this.httpRequest<T>(endpoint, options);
  }

  // ============================================================================
  // Dashboard Stats
  // ============================================================================

  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    return this.httpRequest<DashboardStats>('/analytics/dashboard');
  }

  // ============================================================================
  // Sales Report
  // ============================================================================

  async getSalesReport(
    query?: SalesReportQuery
  ): Promise<ApiResponse<SalesReport[]>> {
    const queryParams = query?.days ? `?days=${query.days}` : '';
    return this.httpRequest<SalesReport[]>(`/analytics/sales${queryParams}`);
  }

  // ============================================================================
  // Top Products
  // ============================================================================

  async getTopProducts(
    query?: TopProductsQuery
  ): Promise<ApiResponse<TopProduct[]>> {
    const queryParams = query?.limit ? `?limit=${query.limit}` : '';
    return this.httpRequest<TopProduct[]>(
      `/analytics/top-products${queryParams}`
    );
  }

  // ============================================================================
  // Manager Stats
  // ============================================================================

  async getManagerStats(): Promise<ApiResponse<ManagerStats[]>> {
    return this.httpRequest<ManagerStats[]>('/analytics/managers');
  }

  // ============================================================================
  // Manager Dashboard
  // ============================================================================

  async getManagerDashboard(
    managerId: string,
    query?: ManagerDashboardQuery
  ): Promise<ApiResponse<ManagerDashboardStats>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<ManagerDashboardStats>(
      `/analytics/manager/dashboard/${managerId}?${queryParams}`
    );
  }

  // ============================================================================
  // Manager Revenue Calculation
  // ============================================================================

  async getRevenueCalculation(
    managerId: string,
    query?: ManagerDashboardQuery
  ): Promise<ApiResponse<RevenueCalculation>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<RevenueCalculation>(
      `/analytics/manager/revenue/${managerId}?${queryParams}`
    );
  }

  // ============================================================================
  // Export Manager Data
  // ============================================================================

  async exportManagerData(
    data: ExportManagerDataRequest
  ): Promise<ApiResponse<ExportManagerDataResponse>> {
    const queryParams = new URLSearchParams({
      format: data.format,
      ...(data.from && { from: data.from }),
      ...(data.to && { to: data.to }),
    }).toString();

    return this.httpRequest<ExportManagerDataResponse>(
      `/analytics/manager/export/${data.managerId}?${queryParams}`,
      {
        method: 'POST',
      }
    );
  }
}

export const analyticsService = new AnalyticsService();
