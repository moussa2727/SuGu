/**
 * Types pour les analytics/statistiques
 * Correspondance stricte avec les interfaces backend
 */

// ============================================================================
// Dashboard Stats
// ============================================================================

export interface DashboardStats {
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

// ============================================================================
// Sales Report
// ============================================================================

export interface SalesReport {
  date: string;
  orders: number;
  revenue: number;
  averageOrderValue: number;
}

// ============================================================================
// Top Products
// ============================================================================

export interface TopProduct {
  id: string;
  name: string;
  totalSold: number;
  averageRating: number;
  companyName: string | null;
}

// ============================================================================
// Manager Stats
// ============================================================================

export interface ManagerStats {
  id: string;
  companyName: string;
  totalProducts: number;
  activeProducts: number;
  isVerified: boolean;
  totalSales: number;
}

// ============================================================================
// Query Parameters
// ============================================================================

export interface SalesReportQuery {
  days?: number;
}

export interface TopProductsQuery {
  limit?: number;
}

// ============================================================================
// Analytics Data (for storing in state)
// ============================================================================

export interface AnalyticsData {
  dashboard: DashboardStats | null;
  salesReport: SalesReport[];
  topProducts: TopProduct[];
  managerStats: ManagerStats[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
}

// ============================================================================
// Audit Log (from schema)
// ============================================================================

export enum AuditAction {
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  VIEW = "VIEW",
  LOGIN = "LOGIN",
  LOGOUT = "LOGOUT",
  CANCEL = "CANCEL",
  COMPLETE = "COMPLETE",
  RESPOND = "RESPOND",
  EXPORT = "EXPORT",
  PASSWORD_CHANGE = "PASSWORD_CHANGE",
  STATUS_CHANGE = "STATUS_CHANGE",
}

export interface AuditLog {
  id: string;
  userId: string | null;
  action: AuditAction;
  entity: string;
  entityId: string | null;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}
