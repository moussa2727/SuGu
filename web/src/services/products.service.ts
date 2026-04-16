/**
 * Service de gestion des produits
 * Correspondance stricte avec les endpoints backend
 */

import {
  ProductResponse,
  ProductListResponse,
  ProductDetailResponse,
  CreateProductData,
  UpdateProductData,
  UpdateStockData,
  UpdateProductStatusData,
  ProductQuery,
  SearchProductsQuery,
  FilterProductsQuery,
  PaginatedStockAlertResponse,
  ManagerProductsSummary,
  UploadProductImageResponse,
  ProductDashboard,
  ManagerDeactivationResult,
  CheckAvailabilityResult,
} from "@/src/types/products.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class ProductsService {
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

  async createProduct(
    data: CreateProductData,
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>("/products", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getAllProducts(
    query?: ProductQuery,
  ): Promise<ApiResponse<ProductListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<ProductListResponse>(`/products?${queryParams}`);
  }

  async getProductById(
    id: string,
  ): Promise<ApiResponse<ProductDetailResponse>> {
    return this.httpRequest<ProductDetailResponse>(`/products/${id}`);
  }

  async updateProduct(
    id: string,
    data: UpdateProductData,
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteProduct(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/products/${id}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Stock Management
  // ============================================================================

  async updateStock(
    id: string,
    data: UpdateStockData,
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}/stock`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async updateProductStatus(
    id: string,
    data: UpdateProductStatusData,
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Manager Routes
  // ============================================================================

  async getManagerDashboard(): Promise<ApiResponse<ProductDashboard>> {
    return this.httpRequest<ProductDashboard>("/products/manager/dashboard");
  }

  async getManagerStats(): Promise<ApiResponse<ManagerProductsSummary>> {
    return this.httpRequest<ManagerProductsSummary>("/products/manager/stats");
  }

  async getManagerProducts(
    includeInactive?: boolean,
  ): Promise<ApiResponse<ProductResponse[]>> {
    const params = includeInactive ? `?includeInactive=${includeInactive}` : "";
    return this.httpRequest<ProductResponse[]>(
      `/products/manager/products${params}`,
    );
  }

  async getManagerAlerts(
    threshold?: number,
  ): Promise<ApiResponse<PaginatedStockAlertResponse>> {
    const params = threshold ? `?threshold=${threshold}` : "";
    return this.httpRequest<PaginatedStockAlertResponse>(
      `/products/manager/alerts${params}`,
    );
  }

  // ============================================================================
  // Admin Routes
  // ============================================================================

  async getProductsByManager(
    managerId: string,
    includeInactive?: boolean,
  ): Promise<ApiResponse<ProductResponse[]>> {
    const params = includeInactive ? `?includeInactive=${includeInactive}` : "";
    return this.httpRequest<ProductResponse[]>(
      `/products/admin/by-manager/${managerId}${params}`,
    );
  }

  async deactivateManagerProducts(
    managerId: string,
  ): Promise<ApiResponse<ManagerDeactivationResult>> {
    return this.httpRequest<ManagerDeactivationResult>(
      `/products/admin/deactivate-manager-products/${managerId}`,
      {
        method: "POST",
      },
    );
  }

  async reactivateManagerProducts(
    managerId: string,
  ): Promise<ApiResponse<ManagerDeactivationResult>> {
    return this.httpRequest<ManagerDeactivationResult>(
      `/products/admin/reactivate-manager-products/${managerId}`,
      {
        method: "POST",
      },
    );
  }

  async getGlobalLowStockAlerts(
    threshold?: number,
  ): Promise<ApiResponse<PaginatedStockAlertResponse>> {
    const params = threshold ? `?threshold=${threshold}` : "";
    return this.httpRequest<PaginatedStockAlertResponse>(
      `/products/admin/low-stock-alerts${params}`,
    );
  }

  // ============================================================================
  // Product Details & Availability
  // ============================================================================

  async getProductDetails(
    id: string,
  ): Promise<ApiResponse<ProductDetailResponse>> {
    return this.httpRequest<ProductDetailResponse>(`/products/${id}/details`);
  }

  async checkAvailability(
    id: string,
    quantity?: number,
  ): Promise<ApiResponse<CheckAvailabilityResult>> {
    const params = quantity ? `?quantity=${quantity}` : "";
    return this.httpRequest<CheckAvailabilityResult>(
      `/products/${id}/availability${params}`,
    );
  }

  // ============================================================================
  // Hard Delete (Admin only)
  // ============================================================================

  async hardDeleteProduct(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/products/${id}/hard`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Search & Filters
  // ============================================================================

  async searchProducts(
    query: SearchProductsQuery,
  ): Promise<ApiResponse<ProductListResponse>> {
    const queryParams = new URLSearchParams(
      Object.entries(query)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, String(v)]),
    ).toString();

    return this.httpRequest<ProductListResponse>(
      `/products/search?${queryParams}`,
    );
  }

  async filterProducts(
    filters: FilterProductsQuery,
  ): Promise<ApiResponse<ProductListResponse>> {
    const queryParams = new URLSearchParams();

    if (filters.categoryId)
      queryParams.append("categoryId", filters.categoryId);
    if (filters.priceRange) {
      queryParams.append("minPrice", String(filters.priceRange[0]));
      queryParams.append("maxPrice", String(filters.priceRange[1]));
    }
    if (filters.inStock !== undefined)
      queryParams.append("inStock", String(filters.inStock));
    if (filters.onSale !== undefined)
      queryParams.append("onSale", String(filters.onSale));
    if (filters.minRating !== undefined)
      queryParams.append("minRating", String(filters.minRating));

    return this.httpRequest<ProductListResponse>(
      `/products/filter?${queryParams.toString()}`,
    );
  }

  // ============================================================================
  // Manager Products
  // ============================================================================

  async getMyProducts(
    query?: ProductQuery,
  ): Promise<ApiResponse<ProductListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<ProductListResponse>(
      `/products/my-products?${queryParams}`,
    );
  }

  async getManagerProductsSummary(): Promise<
    ApiResponse<ManagerProductsSummary>
  > {
    return this.httpRequest<ManagerProductsSummary>(
      "/products/manager/summary",
    );
  }

  // ============================================================================
  // Stock Alerts
  // ============================================================================

  async getStockAlerts(
    page?: number,
    limit?: number,
  ): Promise<ApiResponse<PaginatedStockAlertResponse>> {
    const queryParams = new URLSearchParams();
    if (page !== undefined) queryParams.append("page", String(page));
    if (limit !== undefined) queryParams.append("limit", String(limit));

    return this.httpRequest<PaginatedStockAlertResponse>(
      `/products/stock-alerts?${queryParams.toString()}`,
    );
  }

  async getLowStockProducts(): Promise<ApiResponse<ProductListResponse>> {
    return this.httpRequest<ProductListResponse>("/products/low-stock");
  }

  // ============================================================================
  // Image Upload
  // ============================================================================

  async uploadProductImage(
    file: File,
    productId?: string,
  ): Promise<ApiResponse<UploadProductImageResponse>> {
    const formData = new FormData();
    formData.append("file", file);
    if (productId) formData.append("productId", productId);

    try {
      const token = authService.getToken();
      const response = await fetch(
        `${API_BASE_URL}/api/products/upload-image`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
          },
          body: formData,
        },
      );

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
}

export const productsService = new ProductsService();
