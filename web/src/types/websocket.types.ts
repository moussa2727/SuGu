/**
 * Types pour les événements WebSocket reçus
 */

// Types pour les événements WebSocket (events génériques)
export interface WebSocketEvent {
  id: string;
  type: string;
  data: Record<string, unknown>;
  timestamp: string;
  source: string;
}

// Types pour les filtres d'événements WebSocket
export interface WebSocketEventFilters {
  type?: string;
  source?: string;
  startDate?: string;
  endDate?: string;
}

// Types pour les états de connexion WebSocket
export interface WebSocketConnectionStatus {
  isConnected: boolean;
  isConnecting: boolean;
  lastConnected?: string;
  lastDisconnected?: string;
  error?: string | null;
}

// Types génériques pour les réponses DTO
export interface CompanyResponseDto {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  logoUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductResponseDto {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  priceHT: number;
  priceTTC?: number;
  photoUrl: string;
  stockQuantity: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderResponseDto {
  id: string;
  clientId: string;
  clientName: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewResponseDto {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  title?: string;
  comment?: string;
  isVisible: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentResponseDto {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  transactionRef?: string;
  paidAt?: string;
  createdAt: string;
}

export interface DashboardStatsDto {
  users: {
    total: number;
    active: number;
    newThisMonth: number;
    byRole: Record<string, number>;
  };
  orders: {
    total: number;
    today: number;
    thisMonth: number;
    byStatus: Record<string, number>;
  };
  products: {
    total: number;
    active: number;
    lowStock: number;
    outOfStock: number;
  };
  revenue: {
    today: number;
    thisMonth: number;
    thisYear: number;
    pending: number;
  };
}

// Company Events
export interface CompanyCreatedEvent {
  event: 'companyCreated';
  data: CompanyResponseDto;
}

export interface CompanyUpdatedEvent {
  event: 'companyUpdated';
  data: CompanyResponseDto;
}

export interface CompanyDeletedEvent {
  event: 'companyDeleted';
  data: { id: string };
}

// Products Events
export interface ProductCreatedEvent {
  event: 'productCreated';
  data: ProductResponseDto;
}

export interface ProductUpdatedEvent {
  event: 'productUpdated';
  data: ProductResponseDto;
}

export interface ProductDeletedEvent {
  event: 'productDeleted';
  data: { id: string };
}

export interface ProductLowStockEvent {
  event: 'productLowStock';
  data: {
    id: string;
    name: string;
    stockQuantity: number;
    lowStockThreshold: number;
  };
}

export interface ProductOutOfStockEvent {
  event: 'productOutOfStock';
  data: {
    id: string;
    name: string;
  };
}

// Orders Events
export interface OrderCreatedEvent {
  event: 'orderCreated';
  data: OrderResponseDto;
}

export interface OrderUpdatedEvent {
  event: 'orderUpdated';
  data: OrderResponseDto;
}

export interface OrderStatusChangedEvent {
  event: 'orderStatusChanged';
  data: {
    id: string;
    oldStatus: string;
    newStatus: string;
    changedBy?: string;
    timestamp: string;
  };
}

export interface OrderDeletedEvent {
  event: 'orderDeleted';
  data: { id: string };
}

// Reviews Events
export interface ReviewCreatedEvent {
  event: 'reviewCreated';
  data: ReviewResponseDto;
}

export interface ReviewUpdatedEvent {
  event: 'reviewUpdated';
  data: ReviewResponseDto;
}

export interface ReviewDeletedEvent {
  event: 'reviewDeleted';
  data: { id: string };
}

// Payments Events
export interface PaymentCreatedEvent {
  event: 'paymentCreated';
  data: PaymentResponseDto;
}

export interface PaymentUpdatedEvent {
  event: 'paymentUpdated';
  data: PaymentResponseDto;
}

export interface PaymentStatusChangedEvent {
  event: 'paymentStatusChanged';
  data: {
    id: string;
    oldStatus: string;
    newStatus: string;
    timestamp: string;
  };
}

export interface PaymentDeletedEvent {
  event: 'paymentDeleted';
  data: { id: string };
}

// Analytics Events
export interface DashboardStatsUpdatedEvent {
  event: 'dashboardStatsUpdated';
  data: DashboardStatsDto;
}

// WebSocket Events
export interface WebSocketEventReceived {
  event: 'webSocketEvent';
  data: WebSocketEvent;
}

// Union de tous les événements possibles
export type AllWebSocketEvents =
  | CompanyCreatedEvent
  | CompanyUpdatedEvent
  | CompanyDeletedEvent
  | ProductCreatedEvent
  | ProductUpdatedEvent
  | ProductDeletedEvent
  | ProductLowStockEvent
  | ProductOutOfStockEvent
  | OrderCreatedEvent
  | OrderUpdatedEvent
  | OrderStatusChangedEvent
  | OrderDeletedEvent
  | ReviewCreatedEvent
  | ReviewUpdatedEvent
  | ReviewDeletedEvent
  | PaymentCreatedEvent
  | PaymentUpdatedEvent
  | PaymentStatusChangedEvent
  | PaymentDeletedEvent
  | DashboardStatsUpdatedEvent
  | WebSocketEventReceived;

// Types pour les états WebSocket
export interface WebSocketState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  lastEvent: AllWebSocketEvents | null;
}

// Types pour les callbacks
export type WebSocketEventHandler = (event: AllWebSocketEvents) => void;
export type WebSocketErrorEventHandler = (error: Error) => void;
export type WebSocketConnectEventHandler = () => void;
export type WebSocketDisconnectEventHandler = (reason: string) => void;
