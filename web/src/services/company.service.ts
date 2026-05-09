// ============================================================================
// SERVICE - COMPANY
// ============================================================================
// services/company.service.ts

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

  // ==================== MÉTHODE PRIVÉE POUR UPLOAD MULTIPART ====================
  // L'apiClient ne supporte pas FormData, donc on utilise fetch directement

  private async uploadFile<T>(
    url: string,
    file: File,
    additionalData?: Record<string, unknown>
  ): Promise<T> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const fullUrl = `${baseURL}${url}`;
    
    const formData = new FormData();
    formData.append('file', file);
    
    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });
    }

    const response = await fetch(fullUrl, {
      method: 'POST',
      headers: {
        // Ne pas mettre Content-Type car fetch le définit automatiquement avec le boundary
      },
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ==================== MANAGER ROUTES ====================

  async createMyCompany(data: CreateCompanyData): Promise<Company> {
    const response = await apiClient.post<Company>('/companies', data);
    return response.data;
  }

  async getMyCompany(): Promise<Company> {
    const response = await apiClient.get<Company>('/companies/my-company');
    return response.data;
  }

  async getMyCompanyStats(): Promise<CompanyStats> {
    const response = await apiClient.get<CompanyStats>('/companies/my-company/stats');
    return response.data;
  }

  async updateMyCompany(data: UpdateCompanyData): Promise<Company> {
    const response = await apiClient.patch<Company>('/companies/my-company', data);
    return response.data;
  }

  async deactivateMyCompany(reason?: string): Promise<{ message: string; productsDeactivated: number }> {
    const response = await apiClient.patch<{ message: string; productsDeactivated: number }>(
      '/companies/my-company/deactivate',
      { reason }
    );
    return response.data;
  }

  async uploadMyLogo(file: File): Promise<{ logoUrl: string; publicId: string }> {
    return this.uploadFile<{ logoUrl: string; publicId: string }>(
      '/companies/my-company/logo',
      file
    );
  }

  // ==================== PUBLIC ROUTES ====================

  async findCompanyBySlug(slug: string): Promise<Company | null> {
    try {
      const response = await apiClient.get<Company>(`/companies/slug/${slug}`);
      return response.data;
    } catch {
      return null;
    }
  }

  // ==================== ADMIN ROUTES ====================

  async getAllCompanies(params: CompanyQueryParams = {}): Promise<CompanyListResponse> {
    const queryParams: Record<string, unknown> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams[key] = value;
      }
    });
    
    try {
      // apiClient retourne déjà { data: T } grâce à son interceptor
      const response = await apiClient.get<Company[]>('/companies', { params: queryParams });
      
      // response.data est le tableau d'entreprises (grâce à l'interceptor)
      const companiesData = response.data || [];
      
      // Construire la structure attendue par le store
      return {
        data: companiesData,
        meta: {
          total: companiesData.length,
          page: params.page || 1,
          limit: params.limit || 10,
          totalPages: Math.ceil(companiesData.length / (params.limit || 10))
        }
      };
    } catch (error: any) {
      console.error('Erreur getAllCompanies:', error?.response?.status, error?.response?.data);
      // Retourner un tableau vide plutôt que de propager l'erreur
      return {
        data: [],
        meta: {
          total: 0,
          page: params.page || 1,
          limit: params.limit || 10,
          totalPages: 0
        }
      };
    }
  }

  async getCompanyById(id: string): Promise<Company> {
    const response = await apiClient.get<Company>(`/companies/${id}`);
    return response.data;
  }

  async getCompanyStats(id: string): Promise<CompanyStats> {
    const response = await apiClient.get<CompanyStats>(`/companies/${id}/stats`);
    return response.data;
  }

  async updateCompany(id: string, data: UpdateCompanyData): Promise<Company> {
    const response = await apiClient.patch<Company>(`/companies/${id}`, data);
    return response.data;
  }

  async updateCompanyStatus(id: string, data: UpdateCompanyStatusData): Promise<Company> {
    const response = await apiClient.patch<Company>(`/companies/${id}/status`, data);
    return response.data;
  }

  async activateCompany(id: string): Promise<{ message: string; productsReactivated: number }> {
    const response = await apiClient.patch<{ message: string; productsReactivated: number }>(
      `/companies/${id}/activate`,
      {}
    );
    return response.data;
  }

  async deactivateCompany(id: string, reason?: string): Promise<{ message: string; productsDeactivated: number }> {
    const response = await apiClient.patch<{ message: string; productsDeactivated: number }>(
      `/companies/${id}/deactivate`,
      { reason }
    );
    return response.data;
  }

  async deleteCompany(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/companies/${id}`);
    return response.data;
  }

  async uploadCompanyLogo(id: string, file: File): Promise<{ logoUrl: string; publicId: string }> {
    return this.uploadFile<{ logoUrl: string; publicId: string }>(
      `/companies/${id}/logo`,
      file
    );
  }
}

export const companyService = CompanyService.getInstance();