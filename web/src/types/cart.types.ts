/**
 * Types pour le panier (Cart)
 * Correspondance stricte avec les DTOs et schéma Prisma du backend
 */

// ============================================================================
// Enums (correspondent aux enums Prisma)
// ============================================================================

export enum CartStatus {
  ACTIVE = 'ACTIVE',
  ABANDONED = 'ABANDONED',
  CONVERTED = 'CONVERTED',
  EXPIRED = 'EXPIRED',
}

// ============================================================================
// Cart Item (correspond à CartItemResponseDto du backend)
// ============================================================================

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  currentPrice: number;
  priceChanged: boolean;
  isUnavailable: boolean;
  stockChanged: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// Cart (correspond à CartResponseDto du backend)
// ============================================================================

export interface Cart {
  id: string;
  userId?: string;
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// Add to Cart Data (correspond à AddToCartDto du backend)
// ============================================================================

export interface AddToCartData {
  productId: string;
  quantity: number;
}

// ============================================================================
// Update Cart Item Data (correspond à UpdateCartItemDto du backend)
// ============================================================================

export interface UpdateCartItemData {
  quantity: number;
}

// ============================================================================
// Order Creation Result (retourné par le endpoint /cart/checkout)
// ============================================================================

export interface OrderCreationResult {
  orderId: string;
  orderNumber: string;
}
