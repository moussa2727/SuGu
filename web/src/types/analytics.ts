// ============================================================================
// TYPES - ANALYTICS
// ============================================================================
// types/analytics.ts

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

export interface SalesReportItem {
  date: string;
  orders: number;
  revenue: number;
  averageOrderValue: number;
}

export interface TopProduct {
  id: string;
  name: string;
  totalSold: number;
  averageRating: number;
  companyName: string | null;
}

export interface ManagerStats {
  id: string;
  companyName: string;
  totalProducts: number;
  activeProducts: number;
  isVerified: boolean;
  totalSales: number;
}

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
    criticalStockCount: number;
    evolution: Array<{ date: string; quantity: number }>;
  };
  satisfaction: {
    averageRating: number;
    totalRatings: number;
    ratingDistribution: Record<number, number>;
  };
  commissions: {
    total: number;
    lastCommissionAmount: number;
    lastCommissionPeriod: string;
  };
}

export interface ManagerStatsDisplay {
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
    criticalStockCount: number;
    evolution: Array<{ date: string; quantity: number }>;
  };
  satisfaction: {
    averageRating: number;
    totalRatings: number;
    ratingDistribution: Record<number, number>;
  };
  commissions: {
    total: number;
    lastCommissionAmount: number;
    lastCommissionPeriod: string;
  };
}

export interface Commission {
  id: string;
  managerProfileId: string;
  companyName: string;
  periodStart: Date;
  periodEnd: Date;
  totalSales: number;
  commissionRate: number;
  commissionAmount: number;
  orderCount: number;
  createdAt: Date;
}

export interface CommissionListResponse {
  commissions: Commission[];
  summary: {
    totalCommissions: number;
    totalAmount: number;
  };
}

export interface RevenueCalculation {
  ca: number;
  averageOrderValue: number;
  conversionRate: number;
}

export interface ManagerDashboardComparison {
  period: {
    current: { from: string; to: string; label: string };
    previous: { from: string; to: string; label: string };
  };
  revenue: {
    total: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
    averageOrderValue: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
  };
  orders: {
    total: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
    averageOrderValue: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
  };
  conversion: {
    cartToOrderRate: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
    totalCarts: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
    totalOrders: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
  };
  satisfaction: {
    averageRating: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
    totalRatings: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
  };
  commissions: {
    total: {
      current: number;
      previous: number;
      evolutionPercent: number | null;
      delta: number;
    };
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
    criticalStockCount: number;
    evolution: Array<{ date: string; quantity: number }>;
  };
}

export interface ManagerComparisonParams {
  managerId: string;
  interval?: "day" | "week" | "month" | "year";
  from?: string;
  to?: string;
}
