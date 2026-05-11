// services/company.service.ts (Corrigé)
// ============================================================================

import { apiClient } from '@/lib/api-client';
import type {
  Company,
  CompanyListResponse,
  CompanyStats,
  CreateCompanyData,
  UpdateCompanyData,
  UpdateCompanyStatusData,
  CompanyQueryParams,
} from '@/types/company';

class CompanyService {
  private static instance: CompanyService;

  static getInstance(): CompanyService {
    if (!CompanyService.instance) {
      CompanyService.instance = new CompanyService();
    }
    return CompanyService.instance;
  }

  private async uploadFile<T>(url: string, file: File): Promise<T> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    if (!baseURL) throw new Error('NEXT_PUBLIC_API_URL is not defined');

    const fullUrl = baseURL.endsWith('/')
      ? `${baseURL.slice(0, -1)}${url}`
      : `${baseURL}${url}`;

    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(fullUrl, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { message?: string };
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  // ==================== MANAGER ROUTES ====================

  // POST /companies
  async createMyCompany(data: CreateCompanyData): Promise<Company> {
    const response = await apiClient.post<Company>('/companies', data);
    return response.data;
  }

  // GET /companies/my-company
  async getMyCompany(): Promise<Company> {
    const response = await apiClient.get<Company>('/companies/my-company');
    return response.data;
  }

  // GET /companies/my-company/stats
  async getMyCompanyStats(): Promise<CompanyStats> {
    const response = await apiClient.get<CompanyStats>('/companies/my-company/stats');
    return response.data;
  }

  // PATCH /companies/my-company
  async updateMyCompany(data: UpdateCompanyData): Promise<Company> {
    const response = await apiClient.patch<Company>('/companies/my-company', data);
    return response.data;
  }

  // PATCH /companies/my-company/deactivate
  async deactivateMyCompany(reason?: string): Promise<{ message: string; productsDeactivated: number }> {
    const response = await apiClient.patch<{ message: string; productsDeactivated: number }>(
      '/companies/my-company/deactivate',
      { reason }
    );
    return response.data;
  }

  // POST /companies/my-company/logo
  async uploadMyLogo(file: File): Promise<{ logoUrl: string; publicId: string }> {
    return this.uploadFile<{ logoUrl: string; publicId: string }>('/companies/my-company/logo', file);
  }

  // ==================== PUBLIC ROUTES ====================

  // GET /companies/slug/:slug
  async findCompanyBySlug(slug: string): Promise<Company | null> {
    try {
      const response = await apiClient.get<Company>(`/companies/slug/${slug}`);
      return response.data;
    } catch {
      return null;
    }
  }

  // ==================== ADMIN ROUTES ====================

  // GET /companies
  async getAllCompanies(params: CompanyQueryParams = {}): Promise<CompanyListResponse> {
    const queryParams: Record<string, unknown> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams[key] = value;
      }
    });

    const response = await apiClient.get<CompanyListResponse>('/companies', {
      params: queryParams,
    });
    return response.data;
  }

  // GET /companies/:id
  async getCompanyById(id: string): Promise<Company> {
    const response = await apiClient.get<Company>(`/companies/${id}`);
    return response.data;
  }

  // GET /companies/:id/stats
  async getCompanyStats(id: string): Promise<CompanyStats> {
    const response = await apiClient.get<CompanyStats>(`/companies/${id}/stats`);
    return response.data;
  }

  // PATCH /companies/:id
  async updateCompany(id: string, data: UpdateCompanyData): Promise<Company> {
    const response = await apiClient.patch<Company>(`/companies/${id}`, data);
    return response.data;
  }

  // PATCH /companies/:id/status
  async updateCompanyStatus(id: string, data: UpdateCompanyStatusData): Promise<Company> {
    const response = await apiClient.patch<Company>(`/companies/${id}/status`, data);
    return response.data;
  }

  // PATCH /companies/:id/activate
  async activateCompany(id: string): Promise<{ message: string; productsReactivated: number }> {
    const response = await apiClient.patch<{ message: string; productsReactivated: number }>(
      `/companies/${id}/activate`,
      {}
    );
    return response.data;
  }

  // PATCH /companies/:id/deactivate
  async deactivateCompany(id: string, reason?: string): Promise<{ message: string; productsDeactivated: number }> {
    const response = await apiClient.patch<{ message: string; productsDeactivated: number }>(
      `/companies/${id}/deactivate`,
      { reason }
    );
    return response.data;
  }

  // DELETE /companies/:id
  async deleteCompany(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/companies/${id}`);
    return response.data;
  }

  // POST /companies/:id/logo
  async uploadCompanyLogo(id: string, file: File): Promise<{ logoUrl: string; publicId: string }> {
    return this.uploadFile<{ logoUrl: string; publicId: string }>(`/companies/${id}/logo`, file);
  }
}

export const companyService = CompanyService.getInstance();