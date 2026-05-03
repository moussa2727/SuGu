/**
 * Service de gestion du panier (Cart)
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse } from '@/src/types/auth.types';
import {
  Cart,
  AddToCartData,
  UpdateCartItemData,
  OrderCreationResult,
} from '@/src/types/cart.types';

class CartService {
  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    return this.httpRequest<T>(endpoint, options);
  }

  // ============================================================================
  // Récupérer le panier
  // ============================================================================

  async getCart(): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>('/cart');
  }

  // ============================================================================
  // Ajouter au panier
  // ============================================================================

  async addToCart(data: AddToCartData): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>('/cart/add', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Mettre à jour la quantité
  // ============================================================================

  async updateCartItem(
    itemId: string,
    data: UpdateCartItemData
  ): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>(`/cart/item/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Supprimer un article
  // ============================================================================

  async removeFromCart(itemId: string): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>(`/cart/item/${itemId}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Vider le panier
  // ============================================================================

  async clearCart(): Promise<ApiResponse<Cart>> {
    return this.httpRequest<Cart>('/cart/clear', {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Convertir en commande (checkout)
  // ============================================================================

  async convertToOrder(): Promise<ApiResponse<OrderCreationResult>> {
    return this.httpRequest<OrderCreationResult>('/cart/checkout', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  // ============================================================================
  // Vérifier la disponibilité d'un produit
  // ============================================================================

  async checkProductAvailability(
    productId: string,
    quantity: number = 1
  ): Promise<ApiResponse<{ available: boolean; currentStock: number }>> {
    return this.httpRequest<{ available: boolean; currentStock: number }>(
      `/products/${productId}/availability?quantity=${quantity}`
    );
  }
}

export const cartService = new CartService();
