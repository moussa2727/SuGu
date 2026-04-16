/**
 * Types pour le panier (Cart)
 * Correspondance stricte avec les DTOs et schéma Prisma du backend
 */

// ============================================================================
// Enums (correspondent aux enums Prisma)
// ============================================================================

export enum PaymentMethod {
  CASH = "CASH",
  CARD = "CARD",
  TRANSFER = "TRANSFER",
}

export enum OrderStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  PROCESSING = "PROCESSING",
  SHIPPED = "SHIPPED",
  DELIVERED = "DELIVERED",
  CANCELLED = "CANCELLED",
}

export enum PaymentStatus {
  PENDING = "PENDING",
  PAID = "PAID",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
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
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Cart (correspond à CartResponseDto du backend)
// ============================================================================

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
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
// Convert Cart to Order Data (correspond à ConvertToOrderDto du backend)
// ============================================================================

export interface ConvertToOrderData {
  paymentMethod?: PaymentMethod;
  shippingAddress?: string;
  notes?: string;
}

// ============================================================================
// Order Creation Result
// ============================================================================

export interface OrderCreationResult {
  orderId: string;
  orderNumber: string;
}

// ============================================================================
// Cart Summary (for mini cart display)
// ============================================================================

export interface CartSummary {
  itemCount: number;
  totalAmount: number;
  hasItems: boolean;
  itemsByCategory?: Array<{
    categoryName: string;
    count: number;
    total: number;
  }>;
}

// ============================================================================
// Cart Query Parameters (correspond à CartQueryDto du backend)
// ============================================================================

export interface CartQueryParams {
  userId?: string;
  minItems?: number;
  maxItems?: number;
  minAmount?: number;
  maxAmount?: number;
  createdAfter?: string;
  createdBefore?: string;
  sortBy?: "createdAt" | "updatedAt" | "totalAmount" | "totalItems";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

// ============================================================================
// Cart List Response
// ============================================================================

export interface CartListResponse {
  data: Cart[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================================================
// Stock Validation Types
// ============================================================================

export interface ProductAvailability {
  available: boolean;
  currentStock: number;
}

export interface CartStockValidation {
  valid: boolean;
  unavailableItems: Array<{
    productId: string;
    productName: string;
    requestedQuantity: number;
    availableStock: number;
  }>;
}

// ============================================================================
// Cart Statistics (correspond à CartStatsDto du backend)
// ============================================================================

export interface CartStats {
  totalCarts: number;
  totalItems: number;
  totalValue: number;
  averageCartValue: number;
  averageItemsPerCart: number;
  cartsConvertedToday: number;
  conversionRate: number;
  topProducts: Array<{
    productId: string;
    productName: string;
    count: number;
  }>;
  itemsDistribution: Array<{
    itemsRange: string;
    count: number;
    percentage: number;
  }>;
}

// ============================================================================
// Promo Code Types
// ============================================================================

export interface PromoCodeResult {
  discount: number;
  newTotal: number;
  message: string;
}

export interface RemovePromoResult {
  totalAmount: number;
  message: string;
}

// ============================================================================
// Cart Item Validation Result
// ============================================================================

export interface CartItemValidation {
  valid: boolean;
  item: CartItem;
  errors?: string[];
  warnings?: string[];
}

export interface CartValidationResult {
  valid: boolean;
  items: CartItemValidation[];
  totalErrors: string[];
  totalWarnings: string[];
  canCheckout: boolean;
}

// ============================================================================
// Shipping Estimation Types
// ============================================================================

export interface ShippingMethod {
  name: string;
  cost: number;
  estimatedDays: number;
  description?: string;
}

export interface ShippingEstimate {
  shippingCost: number;
  estimatedDelivery: string;
  availableMethods: ShippingMethod[];
}

// ============================================================================
// Cart Analytics Types
// ============================================================================

export interface CartAnalytics {
  dailyStats: Array<{
    date: string;
    cartsCount: number;
    itemsCount: number;
    totalValue: number;
    conversionRate: number;
  }>;
  weeklyStats: Array<{
    week: string;
    cartsCount: number;
    itemsCount: number;
    totalValue: number;
    conversionRate: number;
  }>;
  monthlyStats: Array<{
    month: string;
    cartsCount: number;
    itemsCount: number;
    totalValue: number;
    conversionRate: number;
  }>;
}

// ============================================================================
// Cart Synchronization Types
// ============================================================================

export interface CartSyncResult {
  success: boolean;
  syncedItems: number;
  updatedItems: CartItem[];
  removedItems: string[];
  conflicts: Array<{
    productId: string;
    localQuantity: number;
    serverQuantity: number;
    resolvedQuantity: number;
  }>;
}

// ============================================================================
// Cart Export/Import Types
// ============================================================================

export interface CartExport {
  version: string;
  exportedAt: string;
  cart: Cart;
  metadata: {
    userAgent?: string;
    platform?: string;
  };
}

export interface CartImportResult {
  success: boolean;
  importedItems: number;
  skippedItems: number;
  errors: string[];
  cart?: Cart;
}
