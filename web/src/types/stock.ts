// ============================================================================
// TYPES - STOCK (Corrigé)
// ============================================================================

export type StockMovementType = "IMPORT" | "ORDER" | "ADJUSTMENT" | "RETURN";

export interface StockMovement {
  id: string;
  productId: string;
  quantity: number;
  oldStock: number;
  newStock: number;
  type: StockMovementType;
  reason: string | null;
  reference: string | null;
  createdBy: string;
  createdAt: Date;
  product?: {
    id: string;
    name: string;
    reference: string | null;
    managerProfile?: {
      id: string;
      companyName: string;
    };
  };
}

export interface StockMovementData {
  quantity: number;
  type: "ADD" | "REMOVE";
  reason?: string;
  reference?: string;
}

export interface StockAdjustmentData {
  newQuantity: number;
  reason?: string;
}

export interface StockAlert {
  id: string;
  productId: string;
  productName?: string;
  reference?: string | null;
  threshold: number;
  currentStock: number;
  message: string;
  isResolved: boolean;
  createdAt: Date;
  resolvedAt: Date | null;
}

export interface StockAlertConfig {
  managerProfileId: string;
  enableAlerts: boolean;
  defaultThreshold: number;
  notifyEmails: string[];
  alertFrequency: "DAILY" | "WEEKLY" | "MONTHLY";
}

export interface StockAlertConfigData {
  defaultThreshold?: number;
  enableAlerts?: boolean;
  alertFrequency?: "DAILY" | "WEEKLY" | "MONTHLY";
  notifyEmails?: string[];
}

export interface StockStats {
  totalProducts: number;
  outOfStock: number;
  lowStock: number;
  totalStockValue: number;
  unresolvedAlerts: number;
}

export interface RestockingSuggestion {
  product: {
    id: string;
    name: string;
    reference: string | null;
    stockQuantity: number;
  };
  suggestedQuantity: number;
  averageDailySales: number;
  daysOfStock: number;
}

export interface RollingInventoryItem {
  id: string;
  name: string;
  reference: string | null;
  stockQuantity: number;
  category: "A" | "B" | "C";
}

export interface RollingInventoryResponse {
  products: RollingInventoryItem[];
  generatedAt: Date;
}

export interface CriticalStockResponse {
  products: Array<{
    id: string;
    name: string;
    stockQuantity: number;
    isOutOfStock: boolean;
    managerProfileId: string;
  }>;
  totalCritical: number;
  generatedAt: Date;
}

export interface AvailabilityCheck {
  available: boolean;
  stockQuantity: number;
  requested: number;
}

export interface StockHistoryResponse {
  data: StockMovement[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface StockAlertResponse {
  data: StockAlert[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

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
