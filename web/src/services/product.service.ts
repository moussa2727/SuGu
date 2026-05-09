// ============================================================================
// SERVICE - PRODUCTS
// ============================================================================
// services/product.service.ts

import { apiClient } from '@/lib/api-client';
import type {
  Product,
  ProductListResponse,
  ProductDetail,
  ProductDashboard,
  StockAlert,
  CreateProductData,
  UpdateProductData,
  ProductQueryParams,
  StockMovementData,
  PriceUpdateData,
  ProductImage,
  CheckAvailabilityResult,
  ManagerDeactivationResult,
  PriceHistory,
} from '@/types/product';

class ProductService {
  private static instance: ProductService;

  static getInstance(): ProductService {
    if (!ProductService.instance) {
      ProductService.instance = new ProductService();
    }
    return ProductService.instance;
  }

  // ==================== MÉTHODE PRIVÉE POUR UPLOAD ====================

  private async uploadFile<T>(
    url: string,
    file: File,
    additionalData?: Record<string, string>
  ): Promise<T> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const fullUrl = `${baseURL}${url}`;
    
    const formData = new FormData();
    formData.append('image', file);
    
    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });
    }

    const response = await fetch(fullUrl, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ==================== PUBLIC ROUTES ====================

  // services/product.service.ts

async getAllProducts(params: ProductQueryParams = {}): Promise<ProductListResponse> {
  const queryParams: Record<string, unknown> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      queryParams[key] = value;
    }
  });
  
  const response = await apiClient.get<ProductListResponse>('/products', { params: queryParams });
  
  const responseData = response.data as any;
  if (responseData && 'data' in responseData && 'meta' in responseData) {
    return responseData;
  }
  
  if (responseData && 'data' in responseData && responseData.data && 'meta' in responseData.data) {
    return responseData.data;
  }
  
  return response.data as ProductListResponse;
}

  async getProductById(id: string): Promise<Product> {
    const response = await apiClient.get<Product>(`/products/${id}`);
    return response.data;
  }

  async getProductDetails(id: string, sessionId?: string): Promise<ProductDetail> {
    // Pour les détails avec sessionId, on utilise fetch directement
    if (sessionId) {
      const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:10000/api/v2';
      const response = await fetch(`${baseURL}/products/${id}/details`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId,
        },
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.json();
    }
    
    const response = await apiClient.get<ProductDetail>(`/products/${id}/details`);
    return response.data;
  }

  async checkProductAvailability(id: string, quantity: number = 1): Promise<CheckAvailabilityResult> {
    const response = await apiClient.get<CheckAvailabilityResult>(`/products/${id}/availability`, {
      params: { quantity },
    });
    return response.data;
  }

  async recordProductView(id: string, sessionId: string): Promise<void> {
    // Utilisation de fetch directement pour le header x-session-id
    const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:10000/api/v2';
    await fetch(`${baseURL}/products/${id}/view`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-id': sessionId,
      },
      credentials: 'include',
    });
  }

  // ==================== MANAGER ROUTES ====================

  async createProduct(data: CreateProductData): Promise<Product> {
    const response = await apiClient.post<Product>('/products', data);
    return response.data;
  }

  async updateProduct(data: UpdateProductData): Promise<Product> {
    const response = await apiClient.put<Product>(`/products/${data.id}`, data);
    return response.data;
  }

  async deleteProduct(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  }

  async getManagerDashboard(): Promise<ProductDashboard> {
    const response = await apiClient.get<ProductDashboard>('/products/manager/dashboard');
    return response.data;
  }

  async getManagerProducts(includeInactive: boolean = false): Promise<Product[]> {
    const response = await apiClient.get<Product[]>('/products/manager/products', {
      params: { includeInactive },
    });
    return response.data;
  }

  async updateProductStock(id: string, data: StockMovementData): Promise<Product> {
    const response = await apiClient.post<Product>(`/products/${id}/stock/manual`, data);
    return response.data;
  }

  async updateProductPrice(id: string, data: PriceUpdateData): Promise<Product> {
    const response = await apiClient.post<Product>(`/products/${id}/price`, data);
    return response.data;
  }

  async getProductPriceHistory(id: string): Promise<PriceHistory[]> {
    const response = await apiClient.get<PriceHistory[]>(`/products/${id}/price/history`);
    return response.data;
  }

  // ==================== ADMIN ROUTES ====================

  async toggleProductStatus(id: string, isActive: boolean, reason?: string): Promise<Product> {
    const response = await apiClient.patch<Product>(`/products/${id}/status`, { isActive, reason });
    return response.data;
  }

  async hardDeleteProduct(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}/hard`);
  }

  async deactivateManagerProducts(managerProfileId: string): Promise<ManagerDeactivationResult> {
    const response = await apiClient.post<ManagerDeactivationResult>(
      `/products/admin/deactivate-manager-products/${managerProfileId}`,
      {}
    );
    return response.data;
  }

  async getGlobalLowStockAlerts(threshold: number = 5): Promise<StockAlert[]> {
    const response = await apiClient.get<StockAlert[]>('/products/admin/low-stock-alerts', {
      params: { threshold },
    });
    return response.data;
  }

  // ==================== PRODUCT IMAGES ====================

  async uploadProductImage(
    productId: string,
    file: File,
    isPrimary?: boolean,
    altText?: string
  ): Promise<ProductImage> {
    const additionalData: Record<string, string> = {};
    if (isPrimary) additionalData.isPrimary = 'true';
    if (altText) additionalData.altText = altText;
    
    return this.uploadFile<ProductImage>(`/products/${productId}/images`, file, additionalData);
  }

  async getProductImages(productId: string): Promise<{ productId: string; images: ProductImage[]; total: number }> {
    const response = await apiClient.get<{ productId: string; images: ProductImage[]; total: number }>(
      `/products/${productId}/images`
    );
    return response.data;
  }

  async setPrimaryImage(productId: string, imageId: string): Promise<ProductImage> {
    const response = await apiClient.patch<ProductImage>(`/products/${productId}/images/${imageId}/primary`, {});
    return response.data;
  }

  async updateImageAltText(productId: string, imageId: string, altText: string): Promise<ProductImage> {
    const response = await apiClient.patch<ProductImage>(`/products/${productId}/images/${imageId}/alt`, { altText });
    return response.data;
  }

  async reorderProductImages(productId: string, imageIds: string[]): Promise<{ success: boolean }> {
    const response = await apiClient.patch<{ success: boolean }>(`/products/${productId}/images/reorder`, { imageIds });
    return response.data;
  }

  async deleteProductImage(productId: string, imageId: string): Promise<{ success: boolean; deletedId: string }> {
    const response = await apiClient.delete<{ success: boolean; deletedId: string }>(
      `/products/${productId}/images/${imageId}`
    );
    return response.data;
  }
}

export const productService = ProductService.getInstance();