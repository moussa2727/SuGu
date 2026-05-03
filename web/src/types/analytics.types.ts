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
    loginRate: number;
    retentionRate: number;
  };
  orders: {
    total: number;
    today: number;
    thisMonth: number;
    byStatus: Record<string, number>;
    averageOrderValue: number;
    conversionRate: number;
  };
  products: {
    total: number;
    active: number;
    lowStock: number;
    outOfStock: number;
    topCategories: Record<string, number>;
    averagePrice: number;
  };
  revenue: {
    today: number;
    thisMonth: number;
    thisYear: number;
    pending: number;
    growthRate: number;
  };
  carts: {
    total: number;
    active: number;
    abandoned: number;
    conversionRate: number;
    totalValue: number;
  };
  notifications: {
    total: number;
    sent: number;
    pending: number;
    failed: number;
    readRate: number;
  };
  contacts: {
    total: number;
    pending: number;
    responded: number;
    responseRate: number;
    avgResponseTime: number;
  };
  reviews: {
    total: number;
    averageRating: number;
    ratingDistribution: Record<number, number>;
    recentCount: number;
  };
  stock: {
    totalValue: number;
    alertsCount: number;
    movementsToday: number;
    criticalProducts: number;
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
// Revenue Calculation (Backend exact)
// ============================================================================

export interface RevenueCalculation {
  ca: number; // Chiffre d'affaires
  averageOrderValue: number; // Panier moyen
  conversionRate: number; // Taux conversion
}

// ============================================================================
// Export Manager Data
// ============================================================================

export interface ExportManagerDataRequest {
  managerId: string;
  format: 'PDF' | 'CSV';
  from?: string;
  to?: string;
}

export interface ExportManagerDataResponse {
  jobId: string;
}

// ============================================================================
// Manager Dashboard Stats
// ============================================================================

export interface ManagerDashboardStats {
  revenue: {
    total: number;
    today: number;
    thisMonth: number;
    thisYear: number;
  };
  orders: {
    total: number;
    today: number;
    thisMonth: number;
    averageOrderValue: number;
  };
  conversion: {
    cartToOrderRate: number;
    totalCarts: number;
    totalOrders: number;
  };
  topProducts: Array<{
    id: string;
    name: string;
    totalSold: number;
    revenue: number;
  }>;
  stock: {
    totalValue: number;
    lowStockCount: number;
    evolution: Array<{
      date: string;
      quantity: number;
    }>;
  };
  satisfaction: {
    averageRating: number;
    totalRatings: number;
    ratingDistribution: Record<number, number>;
  };
}

// ============================================================================
// Manager Stats (pour liste des managers)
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

export interface ManagerDashboardQuery {
  from?: string;
  to?: string;
}

// ============================================================================
// Real Time Sales Events
// ============================================================================

export interface RealTimeSaleEvent {
  type:
    | 'NEW_ORDER'
    | 'ORDER_STATUS_UPDATE'
    | 'PAYMENT_CONFIRMED'
    | 'PRODUCT_SOLD';
  orderId: string;
  orderNumber: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    managerProfileId: string;
    companyName: string;
    companySlug: string;
  }>;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  isForManager?: boolean;
  isForAdmin?: boolean;
}

// ============================================================================
// Analytics Data (for storing in state)
// ============================================================================

export interface AnalyticsData {
  dashboard: DashboardStats | null;
  salesReport: SalesReport[];
  topProducts: TopProduct[];
  managerStats: ManagerStats[];
  managerDashboard: ManagerDashboardStats | null;
  revenueCalculation: RevenueCalculation | null;
  exportJobs: Array<{
    id: string;
    managerId: string;
    format: 'PDF' | 'CSV';
    status: 'pending' | 'processing' | 'completed' | 'failed';
    createdAt: string;
  }>;
  realTimeEvents: RealTimeSaleEvent[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
}

// ============================================================================
// Audit Log (from schema)
// ============================================================================

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  VIEW = 'VIEW',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  CANCEL = 'CANCEL',
  COMPLETE = 'COMPLETE',
  RESPOND = 'RESPOND',
  EXPORT = 'EXPORT',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  STATUS_CHANGE = 'STATUS_CHANGE',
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
