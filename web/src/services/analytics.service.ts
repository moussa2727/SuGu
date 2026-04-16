/**
 * Service de gestion des analytics/statistiques
 * Correspondance stricte avec les endpoints backend
 */

import {
  DashboardStats,
  SalesReport,
  TopProduct,
  ManagerStats,
  SalesReportQuery,
  TopProductsQuery,
} from "@/src/types/analytics.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class AnalyticsService {
  private getAuthHeaders() {
    const token = authService.getToken();
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<ApiResponse<T>> {
    // L'API_BASE_URL contient déjà /api/v1, donc on ajoute juste l'endpoint
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, {
        credentials: "include",
        headers: this.getAuthHeaders(),
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data.message || data.error || `Erreur ${response.status}`,
            code: response.status.toString(),
            details: data,
          },
        };
      }

      return {
        success: true,
        data: data.data ?? data,
        message: data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: "Erreur de connexion au serveur",
          code: "NETWORK_ERROR",
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // ============================================================================
  // Dashboard Stats
  // ============================================================================

  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    return this.httpRequest<DashboardStats>("/analytics/dashboard");
  }

  // ============================================================================
  // Sales Report
  // ============================================================================

  async getSalesReport(
    query?: SalesReportQuery,
  ): Promise<ApiResponse<SalesReport[]>> {
    const queryParams = query?.days ? `?days=${query.days}` : "";
    return this.httpRequest<SalesReport[]>(`/analytics/sales${queryParams}`);
  }

  // ============================================================================
  // Top Products
  // ============================================================================

  async getTopProducts(
    query?: TopProductsQuery,
  ): Promise<ApiResponse<TopProduct[]>> {
    const queryParams = query?.limit ? `?limit=${query.limit}` : "";
    return this.httpRequest<TopProduct[]>(
      `/analytics/top-products${queryParams}`,
    );
  }

  // ============================================================================
  // Manager Stats
  // ============================================================================

  async getManagerStats(): Promise<ApiResponse<ManagerStats[]>> {
    return this.httpRequest<ManagerStats[]>("/analytics/managers");
  }
}

export const analyticsService = new AnalyticsService();
