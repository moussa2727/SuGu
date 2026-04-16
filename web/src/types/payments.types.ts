/**
 * Types pour les paiements
 */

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

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  provider?: PaymentProvider;
  status: PaymentStatus;
  transactionRef?: string;
  metadata?: Record<string, unknown>;
  paidAt?: string;
  createdAt: string;
}

export interface CreatePaymentData {
  orderId: string;
  amount: number;
  currency?: string;
  method: PaymentMethod;
  provider?: PaymentProvider;
  status?: PaymentStatus;
  transactionRef?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdatePaymentData {
  amount?: number;
  currency?: string;
  method?: PaymentMethod;
  provider?: PaymentProvider;
  status?: PaymentStatus;
  transactionRef?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdatePaymentStatusData {
  status: PaymentStatus;
}

export interface PaymentQuery {
  page?: number;
  limit?: number;
  orderId?: string;
  status?: PaymentStatus;
  method?: PaymentMethod;
  provider?: PaymentProvider;
  dateFrom?: Date;
  dateTo?: Date;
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
  createdAt: string;
}

export interface PaymentListResponse {
  data: PaymentResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
