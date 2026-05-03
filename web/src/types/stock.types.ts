/**
 * Types pour la gestion du stock
 * Correspondance stricte avec les DTOs et schéma Prisma du backend
 */

// ============================================================================
// Enums (correspondent aux enums Prisma)
// ============================================================================

export enum StockMovementType {
  ADD = 'ADD',
  REMOVE = 'REMOVE',
  ORDER = 'ORDER',
  RETURN = 'RETURN',
  RESTOCK = 'RESTOCK',
  ADJUST = 'ADJUST',
}

export enum AlertFrequency {
  IMMEDIATE = 'IMMEDIATE',
  HOURLY = 'HOURLY',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
}

// ============================================================================
// Stock Movement Entity & Response
// ============================================================================

export interface StockMovement {
  id: string;
  productId: string;
  product: {
    id: string;
    name: string;
    slug: string;
    photoUrl: string;
    stockQuantity: number;
  };
  quantity: number;
  oldStock: number;
  newStock: number;
  type: StockMovementType;
  reason?: string;
  reference?: string;
  createdBy: string;
  createdAt: string;
}

export interface StockMovementResponse {
  id: string;
  productId: string;
  product: {
    id: string;
    name: string;
    slug: string;
    photoUrl: string;
    stockQuantity: number;
  };
  quantity: number;
  oldStock: number;
  newStock: number;
  type: StockMovementType;
  reason?: string;
  reference?: string;
  createdBy: string;
  createdAt: string;
}

export interface StockMovementListResponse {
  data: StockMovementResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================================================
// Stock Alert Entity & Response
// ============================================================================

export interface StockAlert {
  id: string;
  productId: string;
  product: {
    id: string;
    name: string;
    slug: string;
    photoUrl: string;
    stockQuantity: number;
    lowStockThreshold: number;
  };
  threshold: number;
  currentStock: number;
  message: string;
  isResolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
}

export interface StockAlertResponse {
  id: string;
  productId: string;
  product: {
    id: string;
    name: string;
    slug: string;
    photoUrl: string;
    stockQuantity: number;
    lowStockThreshold: number;
  };
  threshold: number;
  currentStock: number;
  message: string;
  isResolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
}

export interface StockAlertListResponse {
  data: StockAlertResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================================================
// Create/Update Data
// ============================================================================

export interface StockMovementData {
  quantity: number;
  type: StockMovementType;
  reason?: string;
  reference?: string;
}

export interface StockAdjustmentData {
  newQuantity: number;
  reason?: string;
}

export interface StockAlertConfigData {
  defaultThreshold?: number;
  enableAlerts?: boolean;
  alertFrequency?: AlertFrequency;
  notifyEmails?: string[];
}

// ============================================================================
// Query & Filters
// ============================================================================

export interface StockHistoryQuery {
  productId?: string;
  type?: StockMovementType;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface StockAlertQuery {
  isResolved?: boolean;
  page?: number;
  limit?: number;
}

// ============================================================================
// Stock Alert Configuration
// ============================================================================

export interface StockAlertConfig {
  id: string;
  managerProfileId: string;
  defaultThreshold: number;
  enableAlerts: boolean;
  alertFrequency: AlertFrequency;
  notifyEmails: string[];
  lastAlertSent?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Stock Statistics
// ============================================================================

export interface StockStats {
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalMovements: number;
  recentMovements: any[];
  alertsCount: number;
}

// ============================================================================
// Stock Availability Check
// ============================================================================

export interface StockAvailability {
  available: boolean;
  stock: number;
  estimatedRestock?: string | null;
}

export interface BatchStockCheckItem {
  productId: string;
  available: boolean;
  stock: number;
  requested: number;
  estimatedRestock?: string | null;
}

export type BatchStockCheck = BatchStockCheckItem[];
