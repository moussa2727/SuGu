// services/product.service.ts (Corrigé)
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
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
} from "@/src/types/product";

class ProductService {
  private static instance: ProductService;

  static getInstance(): ProductService {
    if (!ProductService.instance) {
      ProductService.instance = new ProductService();
    }
    return ProductService.instance;
  }

  private async uploadFile<T>(
    url: string,
    file: File,
    additionalData?: Record<string, string>,
  ): Promise<T> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const fullUrl = `${baseURL}${url}`;

    const formData = new FormData();
    formData.append("image", file);

    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });
    }

    const response = await fetch(fullUrl, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ==================== PUBLIC ROUTES ====================

  async getAllProducts(
    params: ProductQueryParams = {},
  ): Promise<ProductListResponse> {
    const queryParams: Record<string, unknown> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams[key] = value;
      }
    });

    return apiClient.get<ProductListResponse>("/products", queryParams);
  }

  async getProductById(id: string): Promise<Product> {
    return apiClient.get<Product>(`/products/${id}`);
  }

  async getProductBySlug(slug: string): Promise<Product> {
    return apiClient.get<Product>(`/products/slug/${slug}`);
  }

  async getProductDetails(
    id: string,
    sessionId?: string,
  ): Promise<ProductDetail> {
    if (sessionId) {
      const baseURL = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${baseURL}/products/${id}/details`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "x-session-id": sessionId,
        },
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.json();
    }

    return apiClient.get<ProductDetail>(`/products/${id}/details`);
  }

  async checkProductAvailability(
    id: string,
    quantity: number = 1,
  ): Promise<CheckAvailabilityResult> {
    return apiClient.get<CheckAvailabilityResult>(
      `/products/${id}/availability`,
      {
        params: { quantity },
      },
    );
  }

  async recordProductView(id: string, sessionId: string): Promise<void> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    await fetch(`${baseURL}/products/${id}/view`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-session-id": sessionId,
      },
      credentials: "include",
    });
  }

  // ==================== MANAGER ROUTES ====================

  async createProduct(data: CreateProductData): Promise<Product> {
    return apiClient.post<Product>("/products", data);
  }

  async updateProduct(data: UpdateProductData): Promise<Product> {
    return apiClient.put<Product>(`/products/${data.id}`, data);
  }

  async deleteProduct(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  }

  async getManagerDashboard(): Promise<ProductDashboard> {
    return apiClient.get<ProductDashboard>("/products/manager/dashboard");
  }

  async getManagerProducts(
    includeInactive: boolean = false,
  ): Promise<Product[]> {
    return apiClient.get<Product[]>("/products/manager/products", {
      params: { includeInactive },
    });
  }

  async getManagerProductsSimple(
    _forceRefresh: boolean = false,
  ): Promise<ProductListResponse> {
    const products = await apiClient.get<Product[]>(
      "/products/manager/products",
    );
    return {
      data: products,
      meta: {
        total: products.length,
        page: 1,
        limit: products.length,
        totalPages: 1,
      },
    };
  }

  async getGlobalStockAlerts(threshold: number = 5): Promise<StockAlert[]> {
    return apiClient.get<StockAlert[]>("/products/admin/low-stock-alerts", {
      threshold,
    });
  }

  async updateProductStockManual(
    id: string,
    data: StockMovementData,
  ): Promise<Product> {
    return apiClient.post<Product>(`/products/${id}/stock/manual`, data);
  }

  async getProductPriceHistory(id: string): Promise<PriceHistory[]> {
    return apiClient.get<PriceHistory[]>(`/products/${id}/price/history`);
  }

  async updateProductPrice(
    id: string,
    data: PriceUpdateData,
  ): Promise<Product> {
    return apiClient.post<Product>(`/products/${id}/price`, data);
  }

  // ==================== ADMIN ROUTES ====================

  async toggleProductStatus(
    id: string,
    isActive: boolean,
    reason?: string,
  ): Promise<Product> {
    return apiClient.patch<Product>(`/products/${id}/status`, {
      isActive,
      reason,
    });
  }

  async hardDeleteProduct(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}/hard`);
  }

  async deactivateManagerProducts(
    managerProfileId: string,
  ): Promise<ManagerDeactivationResult> {
    return apiClient.post<ManagerDeactivationResult>(
      `/products/admin/deactivate-manager-products/${managerProfileId}`,
      {},
    );
  }

  async getGlobalLowStockAlerts(threshold: number = 5): Promise<StockAlert[]> {
    return apiClient.get<StockAlert[]>("/products/admin/low-stock-alerts", {
      params: { threshold },
    });
  }

  // ==================== PRODUCT IMAGES ====================

  async uploadProductImage(
    productId: string,
    file: File,
    isPrimary?: boolean,
    altText?: string,
  ): Promise<ProductImage> {
    const additionalData: Record<string, string> = {};
    if (isPrimary !== undefined) additionalData.isPrimary = String(isPrimary);
    if (altText) additionalData.altText = altText;

    return this.uploadFile<ProductImage>(
      `/products/${productId}/images`,
      file,
      additionalData,
    );
  }

  async getProductImages(
    productId: string,
  ): Promise<{ productId: string; images: ProductImage[]; total: number }> {
    return apiClient.get<{
      productId: string;
      images: ProductImage[];
      total: number;
    }>(`/products/${productId}/images`);
  }

  async setPrimaryImage(
    productId: string,
    imageId: string,
  ): Promise<ProductImage> {
    return apiClient.patch<ProductImage>(
      `/products/${productId}/images/${imageId}/primary`,
      {},
    );
  }

  async updateImageAltText(
    productId: string,
    imageId: string,
    altText: string,
  ): Promise<ProductImage> {
    return apiClient.patch<ProductImage>(
      `/products/${productId}/images/${imageId}/alt`,
      { altText },
    );
  }

  async reorderProductImages(
    productId: string,
    imageIds: string[],
  ): Promise<{ success: boolean }> {
    return apiClient.patch<{ success: boolean }>(
      `/products/${productId}/images/reorder`,
      { imageIds },
    );
  }

  async deleteProductImage(
    productId: string,
    imageId: string,
  ): Promise<{ success: boolean; deletedId: string }> {
    return apiClient.delete<{ success: boolean; deletedId: string }>(
      `/products/${productId}/images/${imageId}`,
    );
  }
}

export const productService = ProductService.getInstance();
