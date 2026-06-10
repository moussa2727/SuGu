// types/order.ts (Corrigé)
// ============================================================================

export enum OrderStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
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

export interface OrderHistory {
  id: string;
  status: string;
  description?: string;
  changedBy?: string;
  createdAt: Date;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  managerProfileId?: string;
  companyName?: string;
  companySlug?: string;
}

export interface Order {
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
  history?: OrderHistory[];
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderListResponse {
  data: Order[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateOrderItemData {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
}

export interface CreateOrderData {
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  shippingCost?: number;
  discount?: number;
  notes?: string;
  orderStatus?: OrderStatus;
  paymentStatus?: PaymentStatus;
  items: CreateOrderItemData[];
}

export interface UpdateOrderData {
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  shippingCost?: number;
  discount?: number;
  notes?: string;
  orderStatus?: OrderStatus;
  paymentStatus?: PaymentStatus;
}

export type OrderStatusType =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";
export type PaymentStatusType = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface UpdateOrderStatusData {
  orderStatus: OrderStatusType;
  reason?: string;
}

export interface UpdatePaymentStatusData {
  paymentStatus: PaymentStatus;
}

export interface OrderQueryParams {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  clientId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "createdAt" | "totalAmount" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

export interface CommissionQueryParams {
  days?: number;
}

export interface CommissionSummary {
  days: number;
  totalRevenue: number;
  itemCount: number;
  since: Date;
}

export interface InvoiceCheckResult {
  exists: boolean;
}
