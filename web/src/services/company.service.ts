/**
 * Service de gestion des entreprises
 * Correspondance stricte avec les endpoints backend
 */

import {
  CompanyResponse,
  CompanyListResponse,
  CompanyStats,
  CreateCompanyData,
  UpdateCompanyData,
  UpdateCompanyStatusData,
  CompanyQuery,
  StockAlertConfig,
  UpdateStockAlertConfigData,
  UploadLogoResponse,
} from "@/src/types/company.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class CompanyService {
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
  // CRUD Operations
  // ============================================================================

  async createCompany(
    data: CreateCompanyData,
  ): Promise<ApiResponse<CompanyResponse>> {
    return this.httpRequest<CompanyResponse>("/companies", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getAllCompanies(
    query?: CompanyQuery,
  ): Promise<ApiResponse<CompanyListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<CompanyListResponse>(`/companies?${queryParams}`);
  }

  async getMyCompany(): Promise<ApiResponse<CompanyResponse>> {
    return this.httpRequest<CompanyResponse>("/companies/my-company");
  }

  async getCompanyById(id: string): Promise<ApiResponse<CompanyResponse>> {
    return this.httpRequest<CompanyResponse>(`/companies/${id}`);
  }

  async updateCompany(
    id: string,
    data: UpdateCompanyData,
  ): Promise<ApiResponse<CompanyResponse>> {
    return this.httpRequest<CompanyResponse>(`/companies/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async updateCompanyStatus(
    id: string,
    data: UpdateCompanyStatusData,
  ): Promise<ApiResponse<CompanyResponse>> {
    return this.httpRequest<CompanyResponse>(`/companies/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteCompany(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.httpRequest<{ message: string }>(`/companies/${id}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Statistics
  // ============================================================================

  async getMyStats(): Promise<ApiResponse<CompanyStats>> {
    return this.httpRequest<CompanyStats>("/companies/my-stats");
  }

  async getCompanyStats(id: string): Promise<ApiResponse<CompanyStats>> {
    return this.httpRequest<CompanyStats>(`/companies/${id}/stats`);
  }

  // ============================================================================
  // Logo Upload
  // ============================================================================

  async uploadLogo(
    id: string,
    file: File,
  ): Promise<ApiResponse<UploadLogoResponse>> {
    const formData = new FormData();
    formData.append("file", file);

    return this.httpRequest<UploadLogoResponse>(`/companies/${id}/logo`, {
      method: "POST",
      body: formData,
      headers: {
        // Ne pas définir Content-Type pour FormData
        Authorization: `Bearer ${authService.getToken()}`,
      },
    });
  }

  // ============================================================================
  // Stock Alert Config (si implémenté dans le backend)
  // ============================================================================

  async getStockAlertConfig(): Promise<ApiResponse<StockAlertConfig>> {
    return this.httpRequest<StockAlertConfig>("/companies/stock-alert-config");
  }

  async updateStockAlertConfig(
    data: UpdateStockAlertConfigData,
  ): Promise<ApiResponse<StockAlertConfig>> {
    return this.httpRequest<StockAlertConfig>("/companies/stock-alert-config", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
}

export const companyService = new CompanyService();
