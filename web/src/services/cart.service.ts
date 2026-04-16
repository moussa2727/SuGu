/**
 * Service de gestion du panier (Cart)
 * Correspondance stricte avec les endpoints backend
 */

import {
  Cart,
  AddToCartData,
  UpdateCartItemData,
  ConvertToOrderData,
  OrderCreationResult,
  CartQueryParams,
  CartListResponse,
  CartStats,
  CartAnalytics,
  CartValidationResult,
  CartSyncResult,
  CartExport,
  CartImportResult,
} from "@/src/types/cart.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class CartService {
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
  // Récupérer le panier
  // ============================================================================

  async getCart(): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>("/cart");
  }

  // ============================================================================
  // Ajouter au panier
  // ============================================================================

  async addToCart(data: AddToCartData): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>("/cart/add", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Mettre à jour la quantité
  // ============================================================================

  async updateCartItem(
    itemId: string,
    data: UpdateCartItemData,
  ): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>(`/cart/item/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Supprimer un article
  // ============================================================================

  async removeFromCart(itemId: string): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>(`/cart/item/${itemId}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Vider le panier
  // ============================================================================

  async clearCart(): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>("/cart/clear", {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Convertir en commande (checkout)
  // ============================================================================

  async convertToOrder(
    data: ConvertToOrderData = {},
  ): Promise<ApiResponse<OrderCreationResult>> {
    return this.httpRequest<OrderCreationResult>("/cart/checkout", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Validation de stock et disponibilité
  // ============================================================================

  async checkProductAvailability(
    productId: string,
    quantity: number,
  ): Promise<ApiResponse<{ available: boolean; currentStock: number }>> {
    return this.httpRequest<{ available: boolean; currentStock: number }>(
      `/products/${productId}/check-availability?quantity=${quantity}`,
    );
  }

  async validateCartStock(): Promise<
    ApiResponse<{
      valid: boolean;
      unavailableItems: Array<{
        productId: string;
        productName: string;
        requestedQuantity: number;
        availableStock: number;
      }>;
    }>
  > {
    return this.httpRequest<{
      valid: boolean;
      unavailableItems: Array<{
        productId: string;
        productName: string;
        requestedQuantity: number;
        availableStock: number;
      }>;
    }>("/cart/validate-stock");
  }

  async validateCart(): Promise<ApiResponse<CartValidationResult>> {
    return this.httpRequest<CartValidationResult>("/cart/validate");
  }

  async getCartSummary(): Promise<
    ApiResponse<{
      itemCount: number;
      totalAmount: number;
      hasItems: boolean;
      itemsByCategory: Array<{
        categoryName: string;
        count: number;
        total: number;
      }>;
    }>
  > {
    return this.httpRequest<{
      itemCount: number;
      totalAmount: number;
      hasItems: boolean;
      itemsByCategory: Array<{
        categoryName: string;
        count: number;
        total: number;
      }>;
    }>("/cart/summary");
  }

  // ============================================================================
  // Méthodes utilitaires pour le panier
  // ============================================================================

  async applyPromoCode(promoCode: string): Promise<
    ApiResponse<{
      discount: number;
      newTotal: number;
      message: string;
    }>
  > {
    return this.httpRequest<{
      discount: number;
      newTotal: number;
      message: string;
    }>("/cart/apply-promo", {
      method: "POST",
      body: JSON.stringify({ promoCode }),
    });
  }

  async removePromoCode(): Promise<
    ApiResponse<{
      totalAmount: number;
      message: string;
    }>
  > {
    return this.httpRequest<{
      totalAmount: number;
      message: string;
    }>("/cart/remove-promo", {
      method: "DELETE",
    });
  }

  async estimateShipping(address?: string): Promise<
    ApiResponse<{
      shippingCost: number;
      estimatedDelivery: string;
      availableMethods: Array<{
        name: string;
        cost: number;
        estimatedDays: number;
        description?: string;
      }>;
    }>
  > {
    const params = address ? `?address=${encodeURIComponent(address)}` : "";
    return this.httpRequest<{
      shippingCost: number;
      estimatedDelivery: string;
      availableMethods: Array<{
        name: string;
        cost: number;
        estimatedDays: number;
        description?: string;
      }>;
    }>(`/cart/estimate-shipping${params}`);
  }

  // ============================================================================
  // Méthodes avancées de gestion du panier
  // ============================================================================

  async getCartsList(
    params?: CartQueryParams,
  ): Promise<ApiResponse<CartListResponse>> {
    const queryParams = new URLSearchParams();

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }

    const queryString = queryParams.toString();
    const endpoint = queryString ? `/carts?${queryString}` : "/carts";

    return this.httpRequest<CartListResponse>(endpoint);
  }

  async getCartStats(): Promise<ApiResponse<CartStats>> {
    return this.httpRequest<CartStats>("/carts/stats");
  }

  async getCartAnalytics(
    period?: "daily" | "weekly" | "monthly",
  ): Promise<ApiResponse<CartAnalytics>> {
    const params = period ? `?period=${period}` : "";
    return this.httpRequest<CartAnalytics>(`/carts/analytics${params}`);
  }

  async syncCart(): Promise<ApiResponse<CartSyncResult>> {
    return this.httpRequest<CartSyncResult>("/cart/sync", {
      method: "POST",
    });
  }

  async exportCart(): Promise<ApiResponse<CartExport>> {
    return this.httpRequest<CartExport>("/cart/export");
  }

  async importCart(
    cartData: CartExport,
  ): Promise<ApiResponse<CartImportResult>> {
    return this.httpRequest<CartImportResult>("/cart/import", {
      method: "POST",
      body: JSON.stringify(cartData),
    });
  }

  async duplicateCart(cartId: string): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>(`/carts/${cartId}/duplicate`, {
      method: "POST",
    });
  }

  async mergeCarts(
    sourceCartId: string,
    targetCartId: string,
  ): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>(
      `/carts/${sourceCartId}/merge/${targetCartId}`,
      {
        method: "POST",
      },
    );
  }

  async reserveCart(
    cartId: string,
    durationMinutes: number = 30,
  ): Promise<ApiResponse<{ reservationId: string; expiresAt: string }>> {
    return this.httpRequest<{ reservationId: string; expiresAt: string }>(
      `/carts/${cartId}/reserve`,
      {
        method: "POST",
        body: JSON.stringify({ durationMinutes }),
      },
    );
  }

  async releaseReservation(
    reservationId: string,
  ): Promise<ApiResponse<{ success: boolean }>> {
    return this.httpRequest<{ success: boolean }>(
      `/carts/reservations/${reservationId}/release`,
      {
        method: "DELETE",
      },
    );
  }

  // ============================================================================
  // Méthodes de gestion des erreurs et retry
  // ============================================================================

  async retryFailedOperation(
    operation: "add" | "update" | "remove",
    data:
      | AddToCartData
      | (UpdateCartItemData & { itemId: string })
      | { itemId: string },
    maxRetries: number = 3,
  ): Promise<ApiResponse<Cart>> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        let response: ApiResponse<Cart>;

        switch (operation) {
          case "add":
            response = await this.addToCart(data as AddToCartData);
            break;
          case "update":
            const updateData = data as UpdateCartItemData & { itemId: string };
            response = await this.updateCartItem(updateData.itemId, {
              quantity: updateData.quantity,
            });
            break;
          case "remove":
            const removeData = data as { itemId: string };
            response = await this.removeFromCart(removeData.itemId);
            break;
          default:
            throw new Error("Opération non supportée");
        }

        if (response.success) {
          return response;
        }

        lastError = response.error;

        // Attendre avant de réessayer (exponential backoff)
        if (attempt < maxRetries) {
          await new Promise((resolve) =>
            setTimeout(resolve, Math.pow(2, attempt) * 1000),
          );
        }
      } catch (error) {
        lastError = error;

        if (attempt < maxRetries) {
          await new Promise((resolve) =>
            setTimeout(resolve, Math.pow(2, attempt) * 1000),
          );
        }
      }
    }

    return {
      success: false,
      error: {
        message: `Échec après ${maxRetries} tentatives`,
        code: "MAX_RETRIES_EXCEEDED",
        details: lastError as Record<string, unknown>,
      },
    };
  }
}

export const cartService = new CartService();
