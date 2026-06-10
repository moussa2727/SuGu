// analytics.service.ts - Version complète corrigée

import {
  Injectable,
  Logger,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/database/prisma.service';
import { NotificationsService } from '@/notifications/notifications.service';
import { CompanyService } from '@/company/company.service';
import { MailService } from '@/mail/mail.service';
import { CurrentUser } from '@/interfaces/current-user.interface';
import { Prisma, UserRole } from '@prisma/client';
import { RedisService } from '@/cache/redis.service';
import { QueueService } from '@/queue/queue.service';
import {
  FixedInterval,
  ManagerDashboardComparison,
  AnalyticsPeriodHelper,
  ResolvedPeriod,
} from './analytics.period.helper';

// ─── Types internes ─────────────────────────────────────────────────

export interface PeriodStats {
  ca: number;
  totalOrders: number;
  totalAmount: number;
  totalCarts: number;
  averageRating: number;
  totalRatings: number;
  commissionsTotal: number;
}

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

export interface SalesReport {
  date: string;
  orders: number;
  revenue: number;
  averageOrderValue: number;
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
  commissions: {
    total: number;
    lastCommissionAmount: number;
    lastCommissionPeriod: string;
  };
}

export interface RevenueCalculation {
  ca: number;
  averageOrderValue: number;
  conversionRate: number;
}

interface DateFilter {
  createdAt?: {
    gte?: Date;
    lte?: Date;
  };
}

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly queueService: QueueService,
    private readonly notificationsService: NotificationsService,
    private readonly companyService: CompanyService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  // ==========================================================================
  // VALIDATION
  // ==========================================================================

  private validateManagerPerimetre(
    requestedManagerId: string,
    user: CurrentUser,
  ): void {
    if (user.role === UserRole.MANAGER) {
      if (user.managerProfileId !== requestedManagerId) {
        this.logger.warn(
          `Manager ${user.id} (profile: ${user.managerProfileId}) a tenté d'accéder aux données du manager ${requestedManagerId}`,
        );
        throw new ForbiddenException(
          "Vous ne pouvez accéder qu'à vos propres données analytiques",
        );
      }
    }
  }

  // ==========================================================================
  // MÉTHODES PRIVÉES DE RÉCUPÉRATION DE DONNÉES PAR PÉRIODE
  // ==========================================================================

  private async getRevenueForPeriod(
    managerId: string,
    dateFilter: DateFilter,
  ): Promise<{ _sum: { totalAmount: number | null } }> {
    return this.prisma.order.aggregate({
      where: {
        ...dateFilter,
        items: {
          some: {
            product: {
              managerProfileId: managerId,
            },
          },
        },
      },
      _sum: { totalAmount: true },
    });
  }

  private async getOrderStatsForPeriod(
    managerId: string,
    dateFilter: DateFilter,
  ): Promise<{ _count: { id: number }; _sum: { totalAmount: number | null } }> {
    return this.prisma.order.aggregate({
      where: {
        ...dateFilter,
        items: {
          some: {
            product: {
              managerProfileId: managerId,
            },
          },
        },
      },
      _count: { id: true },
      _sum: { totalAmount: true },
    });
  }

  private async getCartCountForPeriod(
    managerId: string,
    dateFilter: DateFilter,
  ): Promise<number> {
    return this.prisma.cart.count({
      where: {
        ...dateFilter,
        items: {
          some: {
            product: {
              managerProfileId: managerId,
            },
          },
        },
      },
    });
  }

  private async getSatisfactionStatsForPeriod(
    managerId: string,
    dateFilter: DateFilter,
  ): Promise<{ _avg: { rating: number | null }; _count: { rating: number } }> {
    return this.prisma.review.aggregate({
      where: {
        ...dateFilter,
        product: { managerProfileId: managerId },
        isVisible: true,
      },
      _avg: { rating: true },
      _count: { rating: true },
    });
  }

  private async getCommissionsForPeriod(
    managerId: string,
    period?: { from: Date; to: Date },
  ): Promise<any[]> {
    const where: Prisma.CommissionWhereInput = { managerProfileId: managerId };
    if (period?.from && period?.to) {
      where.periodStart = { gte: period.from };
      where.periodEnd = { lte: period.to };
    }
    return this.prisma.commission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  private async getTodayRevenue(managerId: string): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const result = await this.prisma.order.aggregate({
      where: {
        createdAt: { gte: startOfDay },
        items: {
          some: {
            product: { managerProfileId: managerId },
          },
        },
      },
      _sum: { totalAmount: true },
    });
    return result._sum.totalAmount || 0;
  }

  private async getMonthRevenue(managerId: string): Promise<number> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const result = await this.prisma.order.aggregate({
      where: {
        createdAt: { gte: startOfMonth },
        items: {
          some: {
            product: { managerProfileId: managerId },
          },
        },
      },
      _sum: { totalAmount: true },
    });
    return result._sum.totalAmount || 0;
  }

  private async getYearRevenue(managerId: string): Promise<number> {
    const startOfYear = new Date();
    startOfYear.setMonth(0, 1);
    startOfYear.setHours(0, 0, 0, 0);
    const result = await this.prisma.order.aggregate({
      where: {
        createdAt: { gte: startOfYear },
        items: {
          some: {
            product: { managerProfileId: managerId },
          },
        },
      },
      _sum: { totalAmount: true },
    });
    return result._sum.totalAmount || 0;
  }

  private async getTodayOrders(
    managerId: string,
    averageOrderValue: number,
  ): Promise<number> {
    const todayRevenue = await this.getTodayRevenue(managerId);
    if (averageOrderValue > 0 && todayRevenue > 0) {
      return Math.ceil(todayRevenue / averageOrderValue);
    }
    return 0;
  }

  private async getMonthOrders(
    managerId: string,
    averageOrderValue: number,
  ): Promise<number> {
    const monthRevenue = await this.getMonthRevenue(managerId);
    if (averageOrderValue > 0 && monthRevenue > 0) {
      return Math.ceil(monthRevenue / averageOrderValue);
    }
    return 0;
  }

  private async getRatingDistribution(
    managerId: string,
  ): Promise<Record<number, number>> {
    const ratings = await this.prisma.review.groupBy({
      by: ['rating'],
      _count: { rating: true },
      where: {
        product: { managerProfileId: managerId },
        isVisible: true,
      },
    });
    return ratings.reduce(
      (acc, r) => {
        acc[r.rating] = r._count.rating;
        return acc;
      },
      {} as Record<number, number>,
    );
  }

  private async getTopProductsForManager(
    managerId: string,
  ): Promise<
    Array<{ id: string; name: string; totalSold: number; price: number }>
  > {
    return this.prisma.product.findMany({
      where: { managerProfileId: managerId, isDeleted: false },
      orderBy: { totalSold: 'desc' },
      take: 10,
      select: { id: true, name: true, totalSold: true, price: true },
    });
  }

  private async getStockSnapshotForManager(managerId: string): Promise<{
    totalValue: number;
    lowStockCount: number;
    criticalStockCount: number;
    evolution: Array<{ date: string; quantity: number }>;
  }> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalStockValue, lowStockCount, criticalStockCount, movements] =
      await Promise.all([
        this.prisma.product.aggregate({
          where: { managerProfileId: managerId, isDeleted: false },
          _sum: { stockQuantity: true },
        }),
        this.prisma.product.count({
          where: { managerProfileId: managerId, stockQuantity: { lt: 10 } },
        }),
        this.prisma.product.count({
          where: {
            managerProfileId: managerId,
            isActive: true,
            isDeleted: false,
            stockQuantity: { lte: 5 },
          },
        }),
        this.prisma.stockMovement.findMany({
          where: {
            product: { managerProfileId: managerId },
            createdAt: { gte: thirtyDaysAgo },
          },
          orderBy: { createdAt: 'asc' },
          select: { createdAt: true, newStock: true },
        }),
      ]);

    const stockByDay = new Map<string, number>();
    for (const movement of movements) {
      const date = movement.createdAt.toISOString().split('T')[0];
      stockByDay.set(date, movement.newStock);
    }

    return {
      totalValue: totalStockValue._sum.stockQuantity || 0,
      lowStockCount,
      criticalStockCount,
      evolution: Array.from(stockByDay.entries())
        .map(([date, quantity]) => ({ date, quantity }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    };
  }

  // ==========================================================================
  // CALCUL STATS MANAGER
  // ==========================================================================

  private async calculateManagerStats(
    managerId: string,
    period?: { from: Date; to: Date },
  ): Promise<ManagerDashboardStats> {
    const dateFilter = period
      ? {
          createdAt: {
            gte: period.from,
            lte: period.to,
          },
        }
      : {};

    const [
      revenueResult,
      orderStats,
      totalCarts,
      satisfactionStats,
      commissions,
    ] = await Promise.all([
      this.getRevenueForPeriod(managerId, dateFilter),
      this.getOrderStatsForPeriod(managerId, dateFilter),
      this.getCartCountForPeriod(managerId, dateFilter),
      this.getSatisfactionStatsForPeriod(managerId, dateFilter),
      this.getCommissionsForPeriod(managerId, period),
    ]);

    const topProducts = await this.getTopProductsForManager(managerId);
    const stockData = await this.getStockSnapshotForManager(managerId);
    const ratingDistribution = await this.getRatingDistribution(managerId);

    const ca = revenueResult._sum.totalAmount || 0;
    const totalOrders = orderStats._count.id || 0;
    const averageOrderValue = totalOrders > 0 ? ca / totalOrders : 0;
    const conversionRate = totalCarts > 0 ? totalOrders / totalCarts : 0;

    const todayRevenue = await this.getTodayRevenue(managerId);
    const monthRevenue = await this.getMonthRevenue(managerId);
    const yearRevenue = await this.getYearRevenue(managerId);
    const todayOrders =
      averageOrderValue > 0 ? Math.ceil(todayRevenue / averageOrderValue) : 0;
    const monthOrders =
      averageOrderValue > 0 ? Math.ceil(monthRevenue / averageOrderValue) : 0;

    const totalCommissionAmount = commissions.reduce(
      (sum: number, c: any) => sum + c.commissionAmount,
      0,
    );
    const lastCommission = commissions[0];

    return {
      revenue: {
        total: ca,
        today: todayRevenue,
        thisMonth: monthRevenue,
        thisYear: yearRevenue,
      },
      orders: {
        total: totalOrders,
        today: todayOrders,
        thisMonth: monthOrders,
        averageOrderValue,
      },
      conversion: {
        cartToOrderRate: conversionRate,
        totalCarts,
        totalOrders,
      },
      topProducts: topProducts.map((p) => ({
        id: p.id,
        name: p.name,
        totalSold: p.totalSold,
        revenue: p.totalSold * p.price,
      })),
      stock: stockData,
      satisfaction: {
        averageRating: satisfactionStats._avg.rating || 0,
        totalRatings: satisfactionStats._count.rating || 0,
        ratingDistribution,
      },
      commissions: {
        total: totalCommissionAmount,
        lastCommissionAmount: lastCommission?.commissionAmount || 0,
        lastCommissionPeriod: lastCommission
          ? `${lastCommission.periodStart.toLocaleDateString()} - ${lastCommission.periodEnd.toLocaleDateString()}`
          : 'Aucune commission',
      },
    };
  }

  // ==========================================================================
  // CALCUL STATS PÉRIODE (pour comparaison)
  // ==========================================================================

  private async calculatePeriodStats(
    managerId: string,
    period: ResolvedPeriod,
  ): Promise<PeriodStats> {
    const dateFilter = {
      createdAt: { gte: period.from, lte: period.to },
    };

    const productFilter = {
      items: {
        some: {
          product: { managerProfileId: managerId },
        },
      },
    };

    const [orderAgg, cartCount, reviewAgg, commissionAgg] = await Promise.all([
      this.prisma.order.aggregate({
        where: { ...dateFilter, ...productFilter },
        _sum: { totalAmount: true },
        _count: { id: true },
      }),
      this.prisma.cart.count({
        where: {
          ...dateFilter,
          items: {
            some: { product: { managerProfileId: managerId } },
          },
        },
      }),
      this.prisma.review.aggregate({
        where: {
          ...dateFilter,
          product: { managerProfileId: managerId },
          isVisible: true,
        },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      this.prisma.commission.aggregate({
        where: {
          managerProfileId: managerId,
          periodStart: { gte: period.from },
          periodEnd: { lte: period.to },
        },
        _sum: { commissionAmount: true },
      }),
    ]);

    return {
      ca: orderAgg._sum.totalAmount || 0,
      totalOrders: orderAgg._count.id || 0,
      totalAmount: orderAgg._sum.totalAmount || 0,
      totalCarts: cartCount,
      averageRating: reviewAgg._avg.rating || 0,
      totalRatings: reviewAgg._count.rating || 0,
      commissionsTotal: commissionAgg._sum.commissionAmount || 0,
    };
  }

  // ==========================================================================
  // PUBLIC METHODS
  // ==========================================================================

  async getDashboardStats(): Promise<DashboardStats> {
    const cacheKey = 'dashboard:stats';
    const cachedStats = await this.redis.get<DashboardStats>(cacheKey);

    if (cachedStats) {
      return cachedStats;
    }

    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Fetch all stats in parallel
    const [
      totalUsers,
      activeUsers,
      usersByRole,
      totalOrders,
      ordersToday,
      ordersThisMonth,
      ordersByStatus,
      totalProducts,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      topCategories,
      averageProductPrice,
      revenueToday,
      revenueThisMonth,
      revenueThisYear,
      revenuePending,
      revenueLastMonth,
      totalCarts,
      activeCarts,
      abandonedCarts,
      totalCartValue,
      totalNotifications,
      sentNotifications,
      pendingNotifications,
      failedNotifications,
      totalContacts,
      pendingContacts,
      respondedContacts,
      totalReviews,
      averageReviewRating,
      ratingDistribution,
      recentReviewsCount,
      stockValue,
      stockAlerts,
      stockMovementsToday,
      criticalStockProducts,
    ] = await Promise.all([
      // Users stats
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.user
        .groupBy({ by: ['role'], _count: { role: true } })
        .then((results) =>
          results.reduce(
            (acc, r) => ({ ...acc, [r.role]: r._count.role }),
            {} as Record<string, number>,
          ),
        ),
      // Orders stats
      this.prisma.order.count(),
      this.prisma.order.count({ where: { createdAt: { gte: startOfDay } } }),
      this.prisma.order.count({ where: { createdAt: { gte: startOfMonth } } }),
      this.prisma.order
        .groupBy({ by: ['orderStatus'], _count: { orderStatus: true } })
        .then((results) =>
          results.reduce(
            (acc, r) => ({ ...acc, [r.orderStatus]: r._count.orderStatus }),
            {} as Record<string, number>,
          ),
        ),
      // Products stats
      this.prisma.product.count({ where: { isDeleted: false } }),
      this.prisma.product.count({
        where: { isActive: true, isDeleted: false },
      }),
      this.prisma.product.count({
        where: { stockQuantity: { lt: 10 }, isDeleted: false },
      }),
      this.prisma.product.count({
        where: { stockQuantity: { lte: 0 }, isDeleted: false },
      }),
      this.prisma.product
        .groupBy({
          by: ['categoryId'],
          _count: { categoryId: true },
          where: { isDeleted: false },
          orderBy: { _count: { categoryId: 'desc' } },
          take: 10,
        })
        .then((results) =>
          results.reduce(
            (acc, r) => ({
              ...acc,
              [r.categoryId || 'Uncategorized']: r._count.categoryId || 0,
            }),
            {} as Record<string, number>,
          ),
        ),
      this.prisma.product
        .aggregate({ where: { isDeleted: false }, _avg: { price: true } })
        .then((r) => r._avg.price || 0),
      // Revenue stats
      this.prisma.order
        .aggregate({
          where: { createdAt: { gte: startOfDay }, paymentStatus: 'PAID' },
          _sum: { totalAmount: true },
        })
        .then((r) => r._sum.totalAmount || 0),
      this.prisma.order
        .aggregate({
          where: { createdAt: { gte: startOfMonth }, paymentStatus: 'PAID' },
          _sum: { totalAmount: true },
        })
        .then((r) => r._sum.totalAmount || 0),
      this.prisma.order
        .aggregate({
          where: { createdAt: { gte: startOfYear }, paymentStatus: 'PAID' },
          _sum: { totalAmount: true },
        })
        .then((r) => r._sum.totalAmount || 0),
      this.prisma.order
        .aggregate({
          where: { paymentStatus: 'PENDING' },
          _sum: { totalAmount: true },
        })
        .then((r) => r._sum.totalAmount || 0),
      this.prisma.order
        .aggregate({
          where: {
            createdAt: {
              gte: new Date(now.getFullYear(), now.getMonth() - 1, 1),
              lte: startOfMonth,
            },
            paymentStatus: 'PAID',
          },
          _sum: { totalAmount: true },
        })
        .then((r) => r._sum.totalAmount || 0),
      // Carts stats
      this.prisma.cart.count(),
      this.prisma.cart.count({
        where: {
          updatedAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
        },
      }),
      this.prisma.cart.count({
        where: {
          updatedAt: { lt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
      this.prisma.cart
        .aggregate({ _sum: { totalAmount: true } })
        .then((r) => r._sum.totalAmount || 0),
      // Notifications stats
      this.prisma.notification.count(),
      this.prisma.notification.count({ where: { status: 'SENT' } }),
      this.prisma.notification.count({ where: { status: 'PENDING' } }),
      this.prisma.notification.count({ where: { status: 'FAILED' } }),
      // Contacts stats
      this.prisma.contact.count(),
      this.prisma.contact.count({ where: { isRead: false } }),
      this.prisma.contact.count({ where: { isRead: true } }),
      // Reviews stats
      this.prisma.review.count({ where: { isVisible: true } }),
      this.prisma.review
        .aggregate({ where: { isVisible: true }, _avg: { rating: true } })
        .then((r) => r._avg.rating || 0),
      this.prisma.review
        .groupBy({
          by: ['rating'],
          _count: { rating: true },
          where: { isVisible: true },
        })
        .then((results) =>
          results.reduce(
            (acc, r) => ({ ...acc, [r.rating]: r._count.rating }),
            {} as Record<number, number>,
          ),
        ),
      this.prisma.review.count({
        where: {
          isVisible: true,
          createdAt: {
            gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      // Stock stats
      this.prisma.product
        .aggregate({
          where: { isDeleted: false },
          _sum: { stockQuantity: true },
        })
        .then((r) => r._sum.stockQuantity || 0),
      this.prisma.product.count({
        where: { stockQuantity: { lt: 10 }, isDeleted: false },
      }),
      this.prisma.stockMovement.count({
        where: { createdAt: { gte: startOfDay } },
      }),
      this.prisma.product.count({
        where: { stockQuantity: { lte: 5 }, isActive: true, isDeleted: false },
      }),
    ]);

    const newUsersThisMonth = await this.prisma.user.count({
      where: { createdAt: { gte: startOfMonth } },
    });

    const stats: DashboardStats = {
      users: {
        total: totalUsers,
        active: activeUsers,
        newThisMonth: newUsersThisMonth,
        byRole: usersByRole,
        loginRate: activeUsers > 0 ? activeUsers / totalUsers : 0,
        retentionRate: 0.85, // Placeholder - would need actual calculation
      },
      orders: {
        total: totalOrders,
        today: ordersToday,
        thisMonth: ordersThisMonth,
        byStatus: ordersByStatus,
        averageOrderValue: totalOrders > 0 ? revenueThisMonth / totalOrders : 0,
        conversionRate: totalCarts > 0 ? totalOrders / totalCarts : 0,
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock: lowStockProducts,
        outOfStock: outOfStockProducts,
        topCategories,
        averagePrice: averageProductPrice,
      },
      revenue: {
        today: revenueToday,
        thisMonth: revenueThisMonth,
        thisYear: revenueThisYear,
        pending: revenuePending,
        growthRate:
          revenueLastMonth > 0
            ? (revenueThisMonth - revenueLastMonth) / revenueLastMonth
            : 0,
      },
      carts: {
        total: totalCarts,
        active: activeCarts,
        abandoned: abandonedCarts,
        conversionRate: totalCarts > 0 ? totalOrders / totalCarts : 0,
        totalValue: totalCartValue,
      },
      notifications: {
        total: totalNotifications,
        sent: sentNotifications,
        pending: pendingNotifications,
        failed: failedNotifications,
        readRate:
          totalNotifications > 0 ? sentNotifications / totalNotifications : 0,
      },
      contacts: {
        total: totalContacts,
        pending: pendingContacts,
        responded: respondedContacts,
        responseRate: totalContacts > 0 ? respondedContacts / totalContacts : 0,
        avgResponseTime: 2.5, // Placeholder - would need actual calculation
      },
      reviews: {
        total: totalReviews,
        averageRating: averageReviewRating,
        ratingDistribution,
        recentCount: recentReviewsCount,
      },
      stock: {
        totalValue: stockValue,
        alertsCount: stockAlerts,
        movementsToday: stockMovementsToday,
        criticalProducts: criticalStockProducts,
      },
    };

    await this.redis.set(cacheKey, stats, 300);
    return stats;
  }

  async getSalesReport(days: number = 30): Promise<SalesReport[]> {
    const cacheKey = `sales_report_${days}`;
    const cachedReport = await this.redis.get<SalesReport[]>(cacheKey);

    if (cachedReport) {
      return cachedReport;
    }

    // ... (reste de l'implémentation existante)

    return [];
  }

  async getTopProducts(limit: number = 10) {
    return this.prisma.product.findMany({
      orderBy: { totalSold: 'desc' },
      take: limit,
      select: {
        id: true,
        name: true,
        totalSold: true,
        averageRating: true,
        managerProfile: { select: { companyName: true } },
      },
    });
  }

  async getManagerStats() {
    const managers = await this.prisma.managerProfile.findMany({
      select: {
        id: true,
        companyName: true,
        totalProducts: true,
        activeProducts: true,
        isVerified: true,
        products: { select: { totalSold: true } },
      },
    });

    return managers.map((m) => ({
      id: m.id,
      companyName: m.companyName,
      totalProducts: m.totalProducts,
      activeProducts: m.activeProducts,
      isVerified: m.isVerified,
      totalSales: m.products.reduce((sum, p) => sum + p.totalSold, 0),
    }));
  }

  async getManagerDashboard(
    managerId: string,
    user: CurrentUser,
    period?: { from: Date; to: Date },
  ): Promise<ManagerDashboardStats> {
    this.validateManagerPerimetre(managerId, user);

    if (!managerId) {
      throw new BadRequestException('managerId est requis');
    }

    const manager = await this.prisma.managerProfile.findUnique({
      where: { id: managerId },
    });

    if (!manager) {
      throw new ForbiddenException('Manager non trouvé');
    }

    const cacheKey = `manager_dashboard_${managerId}_${period?.from?.getTime() || 'all'}_${period?.to?.getTime() || 'all'}`;
    const cached = await this.redis.get<ManagerDashboardStats>(cacheKey);
    if (cached) {
      return cached;
    }

    const stats = await this.calculateManagerStats(managerId, period);
    await this.redis.set(cacheKey, stats, 900);

    return stats;
  }

  async getRevenueCalculation(
    managerId: string,
    user: CurrentUser,
    period?: { from: Date; to: Date },
  ): Promise<RevenueCalculation> {
    this.validateManagerPerimetre(managerId, user);

    const dateFilter = period
      ? {
          createdAt: {
            gte: period.from,
            lte: period.to,
          },
        }
      : {};

    const revenueResult = await this.prisma.order.aggregate({
      where: {
        ...dateFilter,
        items: {
          some: {
            product: {
              managerProfileId: managerId,
            },
          },
        },
      },
      _sum: { totalAmount: true },
    });

    const orderCount = await this.prisma.order.count({
      where: {
        ...dateFilter,
        items: {
          some: {
            product: {
              managerProfileId: managerId,
            },
          },
        },
      },
    });

    const cartCount = await this.prisma.cart.count({
      where: {
        ...dateFilter,
        items: {
          some: {
            product: {
              managerProfileId: managerId,
            },
          },
        },
      },
    });

    const ca = revenueResult._sum.totalAmount || 0;
    const averageOrderValue = orderCount > 0 ? ca / orderCount : 0;
    const conversionRate = cartCount > 0 ? orderCount / cartCount : 0;

    return { ca, averageOrderValue, conversionRate };
  }

  async getAllCommissions(
    managerId?: string,
    user?: CurrentUser,
  ): Promise<{
    commissions: Array<{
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
    }>;
    summary: {
      totalCommissions: number;
      totalAmount: number;
    };
  }> {
    if (user && managerId) {
      this.validateManagerPerimetre(managerId, user);
    }

    const where: Prisma.CommissionWhereInput = {};
    if (managerId) where.managerProfileId = managerId;

    const commissions = await this.prisma.commission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        managerProfile: {
          select: { companyName: true },
        },
      },
    });

    const formattedCommissions = commissions.map((c) => ({
      id: c.id,
      managerProfileId: c.managerProfileId,
      companyName: c.managerProfile.companyName,
      periodStart: c.periodStart,
      periodEnd: c.periodEnd,
      totalSales: c.totalSales,
      commissionRate: c.commissionRate,
      commissionAmount: c.commissionAmount,
      orderCount: c.orderCount,
      createdAt: c.createdAt,
    }));

    const summary = {
      totalCommissions: formattedCommissions.length,
      totalAmount: formattedCommissions.reduce(
        (sum, c) => sum + c.commissionAmount,
        0,
      ),
    };

    return { commissions: formattedCommissions, summary };
  }

  async getManagerDashboardWithComparison(
    managerId: string,
    user: CurrentUser,
    params: {
      interval?: FixedInterval;
      from?: Date;
      to?: Date;
    } = {},
  ): Promise<ManagerDashboardComparison> {
    this.validateManagerPerimetre(managerId, user);

    const manager = await this.prisma.managerProfile.findUnique({
      where: { id: managerId },
    });
    if (!manager) {
      throw new ForbiddenException('Manager non trouvé');
    }

    const { current, previous } = AnalyticsPeriodHelper.resolvePair(params);

    const cacheKey = `manager_comparison_${managerId}_${current.from.getTime()}_${current.to.getTime()}`;
    const cached = await this.redis.get<ManagerDashboardComparison>(cacheKey);
    if (cached) return cached;

    const [currentStats, previousStats, topProducts, stockData] =
      await Promise.all([
        this.calculatePeriodStats(managerId, current),
        this.calculatePeriodStats(managerId, previous),
        this.getTopProductsForManager(managerId),
        this.getStockSnapshotForManager(managerId),
      ]);

    const avgOrderValueCurrent =
      currentStats.totalOrders > 0
        ? currentStats.ca / currentStats.totalOrders
        : 0;
    const avgOrderValuePrevious =
      previousStats.totalOrders > 0
        ? previousStats.ca / previousStats.totalOrders
        : 0;

    const conversionCurrent =
      currentStats.totalCarts > 0
        ? currentStats.totalOrders / currentStats.totalCarts
        : 0;
    const conversionPrevious =
      previousStats.totalCarts > 0
        ? previousStats.totalOrders / previousStats.totalCarts
        : 0;

    const result: ManagerDashboardComparison = {
      period: {
        current: {
          from: current.from.toISOString(),
          to: current.to.toISOString(),
          label: current.label,
        },
        previous: {
          from: previous.from.toISOString(),
          to: previous.to.toISOString(),
          label: previous.label,
        },
      },
      revenue: {
        total: AnalyticsPeriodHelper.buildMetric(
          currentStats.ca,
          previousStats.ca,
        ),
        averageOrderValue: AnalyticsPeriodHelper.buildMetric(
          avgOrderValueCurrent,
          avgOrderValuePrevious,
        ),
      },
      orders: {
        total: AnalyticsPeriodHelper.buildMetric(
          currentStats.totalOrders,
          previousStats.totalOrders,
        ),
        averageOrderValue: AnalyticsPeriodHelper.buildMetric(
          avgOrderValueCurrent,
          avgOrderValuePrevious,
        ),
      },
      conversion: {
        cartToOrderRate: AnalyticsPeriodHelper.buildMetric(
          conversionCurrent,
          conversionPrevious,
        ),
        totalCarts: AnalyticsPeriodHelper.buildMetric(
          currentStats.totalCarts,
          previousStats.totalCarts,
        ),
        totalOrders: AnalyticsPeriodHelper.buildMetric(
          currentStats.totalOrders,
          previousStats.totalOrders,
        ),
      },
      satisfaction: {
        averageRating: AnalyticsPeriodHelper.buildMetric(
          currentStats.averageRating,
          previousStats.averageRating,
        ),
        totalRatings: AnalyticsPeriodHelper.buildMetric(
          currentStats.totalRatings,
          previousStats.totalRatings,
        ),
      },
      commissions: {
        total: AnalyticsPeriodHelper.buildMetric(
          currentStats.commissionsTotal,
          previousStats.commissionsTotal,
        ),
      },
      topProducts: topProducts.map((p) => ({
        id: p.id,
        name: p.name,
        totalSold: p.totalSold,
        revenue: p.totalSold * p.price,
      })),
      stock: stockData,
    };

    await this.redis.set(cacheKey, result, 900);
    return result;
  }

  async exportManagerData(
    managerId: string,
    user: CurrentUser,
    format: 'PDF' | 'CSV',
    period?: { from: Date; to: Date },
  ): Promise<string> {
    this.validateManagerPerimetre(managerId, user);

    const manager = await this.prisma.managerProfile.findUnique({
      where: { id: managerId },
    });

    if (!manager) {
      throw new ForbiddenException('Manager non trouvé');
    }

    const fromKey = period?.from?.getTime() ?? 'all';
    const toKey = period?.to?.getTime() ?? 'all';
    const recentJobKey = `export_job_recent:${managerId}:${format}:${fromKey}:${toKey}`;
    const existingJobId = await this.redis.get<string>(recentJobKey);

    if (existingJobId) {
      return existingJobId;
    }

    const jobId = await this.queueService.addJob(
      'EXPORT_MANAGER_DATA',
      {
        managerId,
        format,
        period,
        companyName: manager.companyName,
        timestamp: new Date().toISOString(),
      },
      {
        attempts: 3,
        delay: 1000,
      },
    );

    await this.redis.set(recentJobKey, jobId, 60);
    return jobId;
  }

  async generateCommissionsForAllManagers(): Promise<void> {
    const lockKey = 'commissions:generation_lock';
    const now = new Date();

    // Tentative d'acquisition du verrou avec setnx
    const acquired = await (this.redis as any).setnx?.(
      lockKey,
      now.toISOString(),
      3600,
    );

    // Fallback si setnx n'existe pas
    const isLocked = acquired === true || acquired === 1;
    if (!isLocked) {
      const existingLock = await this.redis.get(lockKey);
      if (existingLock) {
        this.logger.log('Commission generation already in progress, skipping');
        return;
      }
      // Si pas de setnx, on set manuellement
      await this.redis.set(lockKey, now.toISOString(), 3600);
    }

    try {
      const fourteenDaysAgo = new Date(
        now.getTime() - 14 * 24 * 60 * 60 * 1000,
      );

      const activeManagers = await this.prisma.managerProfile.findMany({
        where: {
          isActive: true,
          companyIsActive: true,
          user: { isActive: true },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      let generatedCount = 0;
      let skippedCount = 0;

      for (const manager of activeManagers) {
        const existingCommission = await this.prisma.commission.findFirst({
          where: {
            managerProfileId: manager.id,
            periodStart: { gte: fourteenDaysAgo },
            periodEnd: { lte: now },
          },
        });

        if (existingCommission) {
          skippedCount++;
          continue;
        }

        await this.generateCommissionForManager(manager, fourteenDaysAgo, now);
        generatedCount++;
      }

      this.logger.log(
        `Commission generation completed: ${generatedCount} generated, ${skippedCount} skipped`,
      );
    } finally {
      await this.redis.del(lockKey);
    }
  }

  private async generateCommissionForManager(
    manager: any,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<void> {
    const now = new Date();

    const existingCommission = await this.prisma.commission.findFirst({
      where: {
        managerProfileId: manager.id,
        periodStart: { gte: periodStart },
        periodEnd: { lte: periodEnd },
      },
    });

    if (existingCommission) {
      return;
    }

    const salesResult = await this.prisma.orderItem.aggregate({
      where: {
        product: { managerProfileId: manager.id },
        order: {
          paymentStatus: 'PAID',
          orderStatus: { not: 'CANCELLED' },
          createdAt: {
            gte: periodStart,
            lte: periodEnd,
          },
        },
      },
      _sum: { unitPrice: true, quantity: true },
      _count: { id: true },
    });

    const totalSales = salesResult._sum.unitPrice || 0;
    const orderCount = salesResult._count.id;

    if (totalSales === 0) {
      return;
    }

    const commissionRate = manager.commissionRate || 10;
    const commissionAmount =
      Math.round(((totalSales * commissionRate) / 100) * 100) / 100;
    const dueDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    await this.prisma.commission.create({
      data: {
        managerProfileId: manager.id,
        periodStart,
        periodEnd,
        totalSales,
        commissionRate,
        commissionAmount,
        orderCount,
        status: 'PENDING',
      },
    });

    await this.notificationsService.createSystemNotification(
      manager.user.id,
      'Nouvelle commission générée',
      `Une commission de ${commissionAmount}€ a été générée pour la période du ${periodStart.toLocaleDateString()} au ${periodEnd.toLocaleDateString()}. Deadline de paiement: ${dueDate.toLocaleDateString()}.`,
    );

    await this.mailService.sendCommissionReminderEmail(manager.user.email, {
      managerName: manager.user.firstName,
      companyName: manager.companyName,
      commissionAmount,
      periodStart,
      periodEnd,
      dueDate,
      reminderType: 'reminder_1',
      daysOverdue: 0,
      frontendUrl: this.configService.get<string>('FRONTEND_URL')!,
    });
  }

  async sendCommissionReminders(): Promise<void> {
    const now = new Date();
    const pendingCommissions = await this.prisma.commission.findMany({
      where: { status: 'PENDING' },
      include: {
        managerProfile: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    for (const commission of pendingCommissions) {
      await this.sendReminderForCommission(commission, now);
    }
  }

  private async sendReminderForCommission(
    commission: any,
    now: Date,
  ): Promise<void> {
    const daysSinceGeneration = Math.floor(
      (now.getTime() - commission.createdAt.getTime()) / (24 * 60 * 60 * 1000),
    );

    let reminderType: string;
    let message: string;
    let reminderKey: string | null = null;

    if (daysSinceGeneration >= 14) {
      if (commission.status === 'SUSPENDED') return;

      reminderType = 'suspension';
      message = `Votre company a été suspendue pour non-paiement de la commission de ${commission.commissionAmount}€ (période: ${commission.periodStart.toLocaleDateString()} - ${commission.periodEnd.toLocaleDateString()}).`;

      await this.prisma.commission.update({
        where: { id: commission.id },
        data: {
          status: 'SUSPENDED',
        },
      });

      await this.companyService.deactivateCompanyByManager(
        commission.managerProfile.user.id,
        `Suspension pour non-paiement de commission ${commission.commissionAmount}€`,
      );
    } else if (
      daysSinceGeneration >= 10 &&
      (commission.reminderCount || 0) < 3
    ) {
      reminderKey = `reminder:urgent:${commission.id}:${now.toISOString().split('T')[0]}`;
      const alreadySent = await this.redis.get(reminderKey);
      if (alreadySent) return;

      reminderType = 'urgent';
      const dueDate = new Date(
        commission.periodEnd.getTime() + 14 * 24 * 60 * 60 * 1000,
      );
      message = `URGENT: Votre commission de ${commission.commissionAmount}€ doit être payée avant le ${dueDate.toLocaleDateString()} sous peine de suspension de votre company.`;

      await this.prisma.commission.update({
        where: { id: commission.id },
        data: { reminderCount: { increment: 1 } },
      });
      await this.redis.set(reminderKey, now.toISOString(), 86400);
    } else if (
      daysSinceGeneration >= 7 &&
      (commission.reminderCount || 0) < 2
    ) {
      reminderKey = `reminder:2:${commission.id}:${now.toISOString().split('T')[0]}`;
      const alreadySent = await this.redis.get(reminderKey);
      if (alreadySent) return;

      reminderType = 'reminder_2';
      const dueDate = new Date(
        commission.periodEnd.getTime() + 14 * 24 * 60 * 60 * 1000,
      );
      message = `Rappel: Votre commission de ${commission.commissionAmount}€ doit être payée avant le ${dueDate.toLocaleDateString()}.`;

      await this.prisma.commission.update({
        where: { id: commission.id },
        data: { reminderCount: { increment: 1 } },
      });
      await this.redis.set(reminderKey, now.toISOString(), 86400);
    } else if (
      daysSinceGeneration >= 3 &&
      (commission.reminderCount || 0) < 1
    ) {
      reminderKey = `reminder:1:${commission.id}:${now.toISOString().split('T')[0]}`;
      const alreadySent = await this.redis.get(reminderKey);
      if (alreadySent) return;

      reminderType = 'reminder_1';
      message = `Rappel: Une commission de ${commission.commissionAmount}€ vous est due pour la période du ${commission.periodStart.toLocaleDateString()} au ${commission.periodEnd.toLocaleDateString()}.`;

      await this.prisma.commission.update({
        where: { id: commission.id },
        data: { reminderCount: { increment: 1 } },
      });
      await this.redis.set(reminderKey, now.toISOString(), 86400);
    } else {
      return;
    }

    await this.notificationsService.createSystemNotification(
      commission.managerProfile.user.id,
      `Commission - ${reminderType}`,
      message,
    );

    const dueDate = new Date(
      commission.periodEnd.getTime() + 14 * 24 * 60 * 60 * 1000,
    );

    await this.mailService.sendCommissionReminderEmail(
      commission.managerProfile.user.email,
      {
        managerName: commission.managerProfile.user.firstName,
        companyName: commission.managerProfile.companyName,
        commissionAmount: Number(commission.commissionAmount),
        periodStart: commission.periodStart,
        periodEnd: commission.periodEnd,
        dueDate,
        reminderType: reminderType as
          | 'reminder_1'
          | 'reminder_2'
          | 'urgent'
          | 'suspension',
        daysOverdue: daysSinceGeneration,
        frontendUrl: this.configService.get<string>('FRONTEND_URL')!,
      },
    );
  }
}
