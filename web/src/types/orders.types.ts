/**
 * Types pour les commandes
 */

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

export enum PaymentMethod {
  CASH = "CASH",
  CARD = "CARD",
  TRANSFER = "TRANSFER",
}

export enum PaymentProvider {
  STRIPE = "STRIPE",
  ORANGE_MONEY = "ORANGE_MONEY",
  PAYPAL = "PAYPAL",
  CASH_ON_DELIVERY = "CASH_ON_DELIVERY",
  BANK_TRANSFER = "BANK_TRANSFER",
}

export interface OrderItem {
  id?: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal?: number; // Calculé automatiquement par le backend
  managerProfileId?: string; // Ajouté pour le tracking par entreprise
  companyName?: string; // Ajouté pour le tracking par entreprise
  companySlug?: string; // Ajouté pour le tracking par entreprise
}

export interface CreateOrderData {
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  shippingCost?: number;
  discount?: number;
  orderStatus?: OrderStatus;
  paymentStatus?: PaymentStatus;
  items: OrderItem[];
}

export interface UpdateOrderData {
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  shippingCost?: number;
  discount?: number;
  orderStatus?: OrderStatus;
  paymentStatus?: PaymentStatus;
}

export interface UpdateOrderStatusData {
  orderStatus: OrderStatus;
  reason?: string;
}

export interface UpdatePaymentStatusData {
  paymentStatus: PaymentStatus;
}

export interface OrderQuery {
  page?: number;
  limit?: number;
  clientId?: string;
  orderStatus?: OrderStatus;
  paymentStatus?: PaymentStatus;
}

export interface OrderHistoryItem {
  id: string;
  status: string;
  description?: string;
  changedBy?: string;
  createdAt: string;
}

export interface OrderResponse {
  id: string;
  orderNumber: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discount: number;
  totalAmount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryStatus?: string;
  items: OrderItem[];
  history?: OrderHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderListResponse {
  data: OrderResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================================================
// Payment Types (correspondance stricte avec le backend)
// ============================================================================

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  provider?: PaymentProvider;
  status: PaymentStatus;
  transactionRef?: string;
  paidAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface PaymentResponse {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  provider?: PaymentProvider;
  status: PaymentStatus;
  transactionRef?: string;
  paidAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

// ============================================================================
// Order History Types (correspondance stricte avec le backend)
// ============================================================================

export interface OrderHistory {
  id: string;
  orderId: string;
  status: string;
  description?: string;
  changedBy?: string;
  createdAt: string;
}
