// services/cart.service.ts (Corrigé)
// ============================================================================

import { apiClient } from '@/lib/api-client';
import type {
  CartResponse,
  AddToCartData,
  UpdateCartItemData,
  CartMergeResult,
  CheckoutResult,
} from '@/types/cart';

class CartService {
  private static instance: CartService;

  static getInstance(): CartService {
    if (!CartService.instance) {
      CartService.instance = new CartService();
    }
    return CartService.instance;
  }

  private generateUUID(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  private async requestWithHeaders<T>(
    method: string,
    url: string,
    sessionId: string,
    data?: unknown
  ): Promise<T> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const fullUrl = `${baseURL}${url}`;
    
    const response = await fetch(fullUrl, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-session-id': sessionId,
      },
      credentials: 'include',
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
    return this.requestWithHeaders<CartResponse>('GET', '/cart/anonymous', sessionId);
  }

  async addToAnonymousCart(sessionId: string, data: AddToCartData): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>('POST', '/cart/anonymous/add', sessionId, data);
  }

  async updateAnonymousCartItem(
    sessionId: string,
    itemId: string,
    data: UpdateCartItemData
  ): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>(
      'PATCH',
      `/cart/anonymous/item/${itemId}`,
      sessionId,
      data
    );
  }

  async removeFromAnonymousCart(sessionId: string, itemId: string): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>(
      'DELETE',
      `/cart/anonymous/item/${itemId}`,
      sessionId
    );
  }

  async clearAnonymousCart(sessionId: string): Promise<CartResponse> {
    return this.requestWithHeaders<CartResponse>('DELETE', '/cart/anonymous/clear', sessionId);
  }

  // ==================== ROUTES AUTHENTIFIÉES ====================

  async getCart(): Promise<CartResponse> {
    const response = await apiClient.get<CartResponse>('/cart');
    return response.data;
  }

  async addToCart(data: AddToCartData): Promise<CartResponse> {
    const response = await apiClient.post<CartResponse>('/cart/add', data);
    return response.data;
  }

  async updateCartItem(itemId: string, data: UpdateCartItemData): Promise<CartResponse> {
    const response = await apiClient.patch<CartResponse>(`/cart/item/${itemId}`, data);
    return response.data;
  }

  async removeFromCart(itemId: string): Promise<CartResponse> {
    const response = await apiClient.delete<CartResponse>(`/cart/item/${itemId}`);
    return response.data;
  }

  async clearCart(): Promise<CartResponse> {
    const response = await apiClient.delete<CartResponse>('/cart/clear');
    return response.data;
  }

  async checkout(): Promise<CheckoutResult> {
    const response = await apiClient.post<CheckoutResult>('/cart/checkout');
    return response.data;
  }

  async revalidateCart(): Promise<CartResponse> {
    const response = await apiClient.post<CartResponse>('/cart/revalidate');
    return response.data;
  }

  async mergeCarts(sessionId: string): Promise<CartMergeResult> {
    const idempotencyKey = this.generateUUID();
    
    const response = await apiClient.post<CartMergeResult>(
      '/cart/merge',
      {},
      {
        headers: {
          'x-session-id': sessionId,
          'idempotency-key': idempotencyKey,
        },
      }
    );
    return response.data;
  }
}

export const cartService = CartService.getInstance();