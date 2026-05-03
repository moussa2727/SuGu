/**
 * Service de gestion des produits
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse } from '@/src/types/auth.types';
import {
  ProductResponse,
  ProductListResponse,
  ProductDetailResponse,
  CreateProductData,
  UpdateProductData,
  UpdateStockData,
  UpdateProductStatusData,
  ProductQuery,
  PaginatedStockAlertResponse,
  ManagerProductsSummary,
  UploadProductImageResponse,
  ProductDashboard,
  ManagerDeactivationResult,
  CheckAvailabilityResult,
} from '@/src/types/products.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class ProductsService {
  private getAuthHeaders() {
    const token = authService.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, {
        credentials: 'include',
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
          message: 'Erreur de connexion au serveur',
          code: 'NETWORK_ERROR',
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // ============================================================================
  // CRUD Operations
  // ============================================================================

  async createProduct(
    data: CreateProductData
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getAllProducts(
    query?: ProductQuery
  ): Promise<ApiResponse<ProductListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';

    return this.httpRequest<ProductListResponse>(`/products?${queryParams}`);
  }

  async getProductBySlug(
    slug: string
  ): Promise<ApiResponse<ProductDetailResponse>> {
    // Backend n'a pas d'endpoint slug pour les produits
    // Utiliser findAll avec filtre de recherche à la place
    return this.httpRequest<ProductDetailResponse>(`/products?search=${slug}`);
  }

  async getProductById(
    id: string
  ): Promise<ApiResponse<ProductDetailResponse>> {
    return this.httpRequest<ProductDetailResponse>(`/products/${id}`);
  }

  async updateProduct(
    id: string,
    data: UpdateProductData
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteProduct(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/products/${id}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Stock Management
  // ============================================================================

  async updateStock(
    id: string,
    data: UpdateStockData
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async updateProductStatus(
    id: string,
    data: UpdateProductStatusData
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Manager Routes
  // ============================================================================

  async getManagerDashboard(): Promise<ApiResponse<ProductDashboard>> {
    return this.httpRequest<ProductDashboard>('/products/manager/dashboard');
  }

  async getManagerStats(): Promise<ApiResponse<ManagerProductsSummary>> {
    return this.httpRequest<ManagerProductsSummary>('/products/manager/stats');
  }

  async getManagerProducts(
    includeInactive?: boolean
  ): Promise<ApiResponse<ProductResponse[]>> {
    const params = includeInactive ? `?includeInactive=${includeInactive}` : '';
    return this.httpRequest<ProductResponse[]>(
      `/products/manager/products${params}`
    );
  }

  async getManagerAlerts(
    threshold?: number
  ): Promise<ApiResponse<PaginatedStockAlertResponse>> {
    const params = threshold ? `?threshold=${threshold}` : '';
    return this.httpRequest<PaginatedStockAlertResponse>(
      `/products/manager/alerts${params}`
    );
  }

  // ============================================================================
  // Admin Routes
  // ============================================================================

  async getProductsByManager(
    managerId: string,
    includeInactive?: boolean
  ): Promise<ApiResponse<ProductResponse[]>> {
    const params = includeInactive ? `?includeInactive=${includeInactive}` : '';
    return this.httpRequest<ProductResponse[]>(
      `/products/admin/by-manager/${managerId}${params}`
    );
  }

  async deactivateManagerProducts(
    managerId: string
  ): Promise<ApiResponse<ManagerDeactivationResult>> {
    return this.httpRequest<ManagerDeactivationResult>(
      `/products/admin/deactivate-manager-products/${managerId}`,
      {
        method: 'POST',
      }
    );
  }

  async reactivateManagerProducts(
    managerId: string
  ): Promise<ApiResponse<ManagerDeactivationResult>> {
    return this.httpRequest<ManagerDeactivationResult>(
      `/products/admin/reactivate-manager-products/${managerId}`,
      {
        method: 'POST',
      }
    );
  }

  async getGlobalLowStockAlerts(
    threshold?: number
  ): Promise<ApiResponse<PaginatedStockAlertResponse>> {
    const params = threshold ? `?threshold=${threshold}` : '';
    return this.httpRequest<PaginatedStockAlertResponse>(
      `/products/admin/low-stock-alerts${params}`
    );
  }

  // ============================================================================
  // Product Details & Availability
  // ============================================================================

  async getProductDetails(
    id: string
  ): Promise<ApiResponse<ProductDetailResponse>> {
    return this.httpRequest<ProductDetailResponse>(`/products/${id}/details`);
  }

  async checkAvailability(
    id: string,
    quantity?: number
  ): Promise<ApiResponse<CheckAvailabilityResult>> {
    const params = quantity ? `?quantity=${quantity}` : '';
    return this.httpRequest<CheckAvailabilityResult>(
      `/products/${id}/availability${params}`
    );
  }

  async recordProductView(
    id: string,
    sessionId: string
  ): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/products/${id}/view`, {
      method: 'POST',
      headers: {
        'x-session-id': sessionId,
      },
    });
  }

  async getProductViewCount(id: string): Promise<ApiResponse<number>> {
    return this.httpRequest<number>(`/products/${id}/views`);
  }

  async updateStockManual(
    id: string,
    data: {
      quantity: number;
      type: 'ADD' | 'REMOVE' | 'RESTOCK' | 'ORDER' | 'ADJUST' | 'RETURN';
      reason?: string;
      reference?: string;
    }
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}/stock/manual`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getStockMovements(id: string): Promise<ApiResponse<any[]>> {
    return this.httpRequest<any[]>(`/products/${id}/stock/movements`);
  }

  async updatePrice(
    id: string,
    data: {
      price: number;
      discountPrice?: number | null;
      reason?: string;
    }
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}/price`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPriceHistory(id: string): Promise<ApiResponse<any[]>> {
    return this.httpRequest<any[]>(`/products/${id}/price/history`);
  }

  async searchManagerProducts(filters: {
    search?: string;
    reference?: string;
    isActive?: boolean;
    includeDeleted?: boolean;
    minStock?: number;
    maxStock?: number;
    inStock?: boolean;
    outOfStock?: boolean;
    categoryId?: string;
    hasDiscount?: boolean;
    page?: number;
    limit?: number;
    sortBy?: string;
    order?: 'asc' | 'desc';
  }): Promise<ApiResponse<ProductListResponse>> {
    const queryParams = new URLSearchParams(
      Object.entries(filters)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, String(v)])
    ).toString();

    return this.httpRequest<ProductListResponse>(
      `/products/manager/products/search?${queryParams}`
    );
  }

  async restoreProduct(
    id: string,
    activate: boolean
  ): Promise<ApiResponse<ProductResponse>> {
    return this.httpRequest<ProductResponse>(`/products/${id}/restore`, {
      method: 'PATCH',
      body: JSON.stringify({ activate }),
    });
  }

  async hardDeleteProduct(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/products/${id}/hard`, {
      method: 'DELETE',
    });
  }

  async exportProductsToCsv(managerId?: string): Promise<void> {
    const params = managerId ? `?managerId=${managerId}` : '';
    const token = authService.getToken();
    const response = await fetch(
      `${API_BASE_URL}/products/export/csv${params}`,
      {
        credentials: 'include',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to export products');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  // ============================================================================
  // Product Images - SECTION DÉSACTIVÉE (BACKEND NON IMPLEMENTÉ)
  // ============================================================================

  // NOTE: Ces endpoints ne sont pas encore implémentés dans le backend
  // Ils retourneront une erreur 404 pour l'instant

  async uploadProductImage(
    productId: string,
    file: File
  ): Promise<ApiResponse<UploadProductImageResponse>> {
    // Endpoint non implémenté dans le backend
    return this.httpRequest<UploadProductImageResponse>(
      `/products/${productId}/images`,
      {
        method: 'POST',
        body: this.createFormData(file),
      }
    );
  }

  async getProductImages(productId: string): Promise<ApiResponse<any[]>> {
    // Endpoint non implémenté dans le backend
    return this.httpRequest<any[]>(`/products/${productId}/images`);
  }

  async setPrimaryImage(
    productId: string,
    imageId: string
  ): Promise<ApiResponse<void>> {
    // Endpoint non implémenté dans le backend
    return this.httpRequest<void>(
      `/products/${productId}/images/${imageId}/primary`,
      {
        method: 'PATCH',
      }
    );
  }

  async updateImageAlt(
    productId: string,
    imageId: string,
    alt: string
  ): Promise<ApiResponse<void>> {
    // Endpoint non implémenté dans le backend
    return this.httpRequest<void>(
      `/products/${productId}/images/${imageId}/alt`,
      {
        method: 'PATCH',
        body: JSON.stringify({ alt }),
      }
    );
  }

  async reorderImages(
    productId: string,
    imageIds: string[]
  ): Promise<ApiResponse<void>> {
    // Endpoint non implémenté dans le backend
    return this.httpRequest<void>(`/products/${productId}/images/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ imageIds }),
    });
  }

  async deleteProductImage(
    productId: string,
    imageId: string
  ): Promise<ApiResponse<void>> {
    // Endpoint non implémenté dans le backend
    return this.httpRequest<void>(`/products/${productId}/images/${imageId}`, {
      method: 'DELETE',
    });
  }

  private createFormData(file: File): FormData {
    const formData = new FormData();
    formData.append('file', file);
    return formData;
  }
}

export const productsService = new ProductsService();
