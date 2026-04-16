/**
 * Types pour les Webhooks
 * Correspondance stricte avec le backend WebhooksGateway
 */

// ============================================================================
// Enum des types d'événements webhook
// ============================================================================

export enum WebhookEventType {
  PAYMENT_SUCCEEDED = "payment.succeeded",
  PAYMENT_FAILED = "payment.failed",
  PAYMENT_REFUNDED = "payment.refunded",
  PAYMENT_DISPUTE = "payment.dispute",
  ORDER_CREATED = "order.created",
  ORDER_UPDATED = "order.updated",
  ORDER_CANCELLED = "order.cancelled",
  PRODUCT_LOW_STOCK = "product.low_stock",
  PRODUCT_OUT_OF_STOCK = "product.out_of_stock",
}

// ============================================================================
// Interface d'un événement webhook
// ============================================================================

export interface WebhookEvent {
  id: string;
  type: WebhookEventType;
  provider: "stripe" | "orange" | "paypal" | "system";
  timestamp: string;
  payload: Record<string, unknown>;
  signature?: string;
}

// ============================================================================
// Types pour les payloads spécifiques
// ============================================================================

export interface PaymentPayload {
  paymentId: string;
  orderId: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  provider?: string;
  transactionRef?: string;
}

export interface OrderPayload {
  orderId: string;
  userId: string;
  status: string;
  totalAmount: number;
  items?: Array<{
    productId: string;
    quantity: number;
    price: number;
  }>;
}

export interface ProductPayload {
  productId: string;
  name: string;
  stock: number;
  threshold?: number;
  managerId?: string;
}

// ============================================================================
// État de la connexion WebSocket
// ============================================================================

export type WebSocketConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error"
  | "reconnecting";

// ============================================================================
// Configuration des abonnements
// ============================================================================

export interface WebhookSubscription {
  orderId?: string;
  userId?: string;
}

// ============================================================================
// Store state
// ============================================================================

export interface WebhooksState {
  events: WebhookEvent[];
  unreadEvents: WebhookEvent[];
  isConnected: boolean;
  status: WebSocketConnectionStatus;
  error: string | null;
  subscribedOrders: string[];
  subscribedUser: string | null;
}

// ============================================================================
// Actions du store
// ============================================================================

export interface WebhookEventFilters {
  types?: WebhookEventType[];
  providers?: string[];
  startDate?: string;
  endDate?: string;
  read?: boolean;
}
