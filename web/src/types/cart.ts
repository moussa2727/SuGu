  
// ============================================================================
// TYPES - CART
// ============================================================================
// types/cart.ts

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

export interface CartResponse {
  id: string;
  userId?: string;
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AddToCartData {
  productId: string;
  quantity: number;
}

export interface UpdateCartItemData {
  quantity: number;
}

export interface CartMergeResult {
  cart: CartResponse;
  mergedCount: number;
}

export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
}

export interface CartValidationResult {
  valid: boolean;
  items: Array<{
    valid: boolean;
    item: CartItem;
    errors?: string[];
    warnings?: string[];
  }>;
  totalErrors: string[];
  totalWarnings: string[];
  canCheckout: boolean;
}