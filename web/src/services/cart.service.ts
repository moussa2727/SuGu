// services/cart.service.ts (Corrigé)
import { apiClient } from "@/src/lib/api-client";
import type {
  CartResponse,
  AddToCartData,
  UpdateCartItemData,
  CartMergeResult,
  CheckoutResult,
} from "@/src/types/cart";

class CartService {
  private static instance: CartService;

  static getInstance(): CartService {
    if (!CartService.instance) {
      CartService.instance = new CartService();
    }
    return CartService.instance;
  }

  private generateUUID(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  private async requestWithHeaders<T>(
    method: string,
    url: string,
    sessionId: string,
    data?: unknown,
  ): Promise<T> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const fullUrl = `${baseURL}${url}`;

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      "x-session-id": sessionId,
    };

    //  AJOUTER IDEMPOTENCY-KEY pour toutes les requêtes POST/PATCH/DELETE
    if (method === "POST" || method === "PATCH" || method === "DELETE") {
      headers["idempotency-key"] = this.generateUUID();
    }

    const response = await fetch(fullUrl, {
      method,
      headers,
      credentials: "include",
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // ==================== ROUTES ANONYMES ====================

  async getAnonymousCart(sessionId: string): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>(
      "GET",
      "/cart/anonymous",
      sessionId,
    );
  }

  async addToAnonymousCart(
    sessionId: string,
    data: AddToCartData,
  ): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>(
      "POST",
      "/cart/anonymous/add",
      sessionId,
      data,
    );
  }

  async updateAnonymousCartItem(
    sessionId: string,
    itemId: string,
    data: UpdateCartItemData,
  ): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>(
      "PATCH",
      `/cart/anonymous/item/${itemId}`,
      sessionId,
      data,
    );
  }

  async removeFromAnonymousCart(
    sessionId: string,
    itemId: string,
  ): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>(
      "DELETE",
      `/cart/anonymous/item/${itemId}`,
      sessionId,
    );
  }

  async clearAnonymousCart(sessionId: string): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>(
      "DELETE",
      "/cart/anonymous/clear",
      sessionId,
    );
  }

  // ==================== ROUTES AUTHENTIFIÉES ====================

  async getCart(): Promise<CartResponse> {
    return apiClient.get<CartResponse>("/cart");
  }

  async addToCart(data: AddToCartData): Promise<CartResponse> {
    //  Ajouter idempotency-key pour les requêtes authentifiées aussi
    const idempotencyKey = this.generateUUID();
    return apiClient.post<CartResponse>("/cart/add", data, {
      headers: { "idempotency-key": idempotencyKey } as HeadersInit,
    });
  }

  async updateCartItem(
    itemId: string,
    data: UpdateCartItemData,
  ): Promise<CartResponse> {
    const idempotencyKey = this.generateUUID();
    return apiClient.patch<CartResponse>(`/cart/item/${itemId}`, data, {
      headers: { "idempotency-key": idempotencyKey } as HeadersInit,
    });
  }

  async removeFromCart(itemId: string): Promise<CartResponse> {
    const idempotencyKey = this.generateUUID();
    return apiClient.delete<CartResponse>(`/cart/item/${itemId}`, {
      headers: { "idempotency-key": idempotencyKey } as HeadersInit,
    });
  }

  async clearCart(): Promise<CartResponse> {
    const idempotencyKey = this.generateUUID();
    return apiClient.delete<CartResponse>("/cart/clear", {
      headers: { "idempotency-key": idempotencyKey } as HeadersInit,
    });
  }

  async checkout(): Promise<CheckoutResult> {
    const idempotencyKey = this.generateUUID();
    return apiClient.post<CheckoutResult>(
      "/cart/checkout",
      {},
      {
        headers: { "idempotency-key": idempotencyKey } as HeadersInit,
      },
    );
  }

  async revalidateCart(): Promise<CartResponse> {
    return apiClient.post<CartResponse>("/cart/revalidate");
  }

  async mergeCarts(sessionId: string): Promise<CartMergeResult> {
    const idempotencyKey = this.generateUUID();

    return apiClient.post<CartMergeResult>(
      "/cart/merge",
      {},
      {
        headers: {
          "x-session-id": sessionId,
          "idempotency-key": idempotencyKey,
        } as HeadersInit,
      },
    );
  }
}

export const cartService = CartService.getInstance();
