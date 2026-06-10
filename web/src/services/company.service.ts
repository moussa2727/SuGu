// services/company.service.ts (Corrigé)
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
import type {
  Company,
  CompanyListResponse,
  CompanyStats,
  CreateCompanyData,
  UpdateCompanyData,
  UpdateCompanyStatusData,
  CompanyQueryParams,
} from "@/src/types/company";

class CompanyService {
  private static instance: CompanyService;

  static getInstance(): CompanyService {
    if (!CompanyService.instance) {
      CompanyService.instance = new CompanyService();
    }
    return CompanyService.instance;
  }

  private getIdempotencyKey(): string {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  private getIdempotencyHeaders(): HeadersInit {
    return {
      "idempotency-key": this.getIdempotencyKey(),
    };
  }

  private async uploadFile<T>(
    url: string,
    file: File,
    headers: HeadersInit = {},
  ): Promise<T> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    if (!baseURL) throw new Error("NEXT_PUBLIC_API_URL is not defined");

    const fullUrl = baseURL.endsWith("/")
      ? `${baseURL.slice(0, -1)}${url}`
      : `${baseURL}${url}`;

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(fullUrl, {
      method: "POST",
      credentials: "include",
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  // ==================== MANAGER ROUTES ====================

  // POST /companies
  async createMyCompany(data: CreateCompanyData): Promise<Company> {
    return apiClient.post<Company>(
      "/companies",
      data,
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // GET /companies/my-company
  async getMyCompany(): Promise<Company> {
    return apiClient.get<Company>("/companies/my-company");
  }

  // GET /companies/my-company/stats
  async getMyCompanyStats(): Promise<CompanyStats> {
    return apiClient.get<CompanyStats>("/companies/my-company/stats");
  }

  // PATCH /companies/my-company
  async updateMyCompany(data: UpdateCompanyData): Promise<Company> {
    return apiClient.patch<Company>(
      "/companies/my-company",
      data,
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // PATCH /companies/my-company/deactivate
  async deactivateMyCompany(
    reason?: string,
  ): Promise<{ message: string; productsDeactivated: number }> {
    return apiClient.patch<{ message: string; productsDeactivated: number }>(
      "/companies/my-company/deactivate",
      { reason },
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // POST /companies/my-company/logo
  async uploadMyLogo(
    file: File,
  ): Promise<{ logoUrl: string; publicId: string }> {
    return this.uploadFile<{ logoUrl: string; publicId: string }>(
      "/companies/my-company/logo",
      file,
      this.getIdempotencyHeaders(),
    );
  }

  // ==================== PUBLIC ROUTES ====================

  // GET /companies/slug/:slug
  async findCompanyBySlug(slug: string): Promise<Company | null> {
    try {
      return apiClient.get<Company>(`/companies/slug/${slug}`);
    } catch {
      return null;
    }
  }

  // ==================== ADMIN ROUTES ====================

  // GET /companies
  async getAllCompanies(
    params: CompanyQueryParams = {},
  ): Promise<CompanyListResponse> {
    const queryParams: Record<string, unknown> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams[key] = value;
      }
    });

    return apiClient.get<CompanyListResponse>("/companies", {
      params: queryParams,
    });
  }

  // GET /companies/:id
  async getCompanyById(id: string): Promise<Company> {
    return apiClient.get<Company>(`/companies/${id}`);
  }

  // GET /companies/:id/stats
  async getCompanyStats(id: string): Promise<CompanyStats> {
    return apiClient.get<CompanyStats>(`/companies/${id}/stats`);
  }

  // PATCH /companies/:id
  async updateCompany(id: string, data: UpdateCompanyData): Promise<Company> {
    return apiClient.patch<Company>(
      `/companies/${id}`,
      data,
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // PATCH /companies/:id/status
  async updateCompanyStatus(
    id: string,
    data: UpdateCompanyStatusData,
  ): Promise<Company> {
    return apiClient.patch<Company>(
      `/companies/${id}/status`,
      data,
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // PATCH /companies/:id/activate
  async activateCompany(
    id: string,
  ): Promise<{ message: string; productsReactivated: number }> {
    return apiClient.patch<{ message: string; productsReactivated: number }>(
      `/companies/${id}/activate`,
      {},
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // PATCH /companies/:id/deactivate
  async deactivateCompany(
    id: string,
    reason?: string,
  ): Promise<{ message: string; productsDeactivated: number }> {
    return apiClient.patch<{ message: string; productsDeactivated: number }>(
      `/companies/${id}/deactivate`,
      { reason },
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // DELETE /companies/:id
  async deleteCompany(id: string): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(
      `/companies/${id}`,
      undefined,
      this.getIdempotencyHeaders(),
    );
  }

  // POST /companies/:id/logo
  async uploadCompanyLogo(
    id: string,
    file: File,
  ): Promise<{ logoUrl: string; publicId: string }> {
    return this.uploadFile<{ logoUrl: string; publicId: string }>(
      `/companies/${id}/logo`,
      file,
      this.getIdempotencyHeaders(),
    );
  }
}

export const companyService = CompanyService.getInstance();
