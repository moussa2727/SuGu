import {
  Injectable,
  Logger,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/database/prisma.service';
import { NotificationsService } from '@/notifications/notifications.service';
import { CompanyService } from '@/company/company.service';
import { MailService } from '@/mail/mail.service';
import { CurrentUser } from '@/interfaces/current-user.interface';
import {
  PaymentStatus,
  CartStatus,
  NotificationStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { RedisService } from '@/cache/redis.service';
import { QueueService } from '@/queue/queue.service';
import {
  FixedInterval,
  ManagerDashboardComparison,
  AnalyticsPeriodHelper,
  ResolvedPeriod,
} from './analytics.period.helper';

// ─── Types internes du patch ─────────────────────────────────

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

  /**
   * Valider le périmètre : un MANAGER ne peut accéder qu'à ses propres données
   * Comparer avec managerProfileId, pas avec l'ID utilisateur
   */
  private validateManagerPerimetre(
    requestedManagerId: string,
    user: CurrentUser,
  ): void {
    if (user.role === UserRole.MANAGER) {
      // ✅ Correction : comparer avec managerProfileId, pas avec user.id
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

  /**
   * Obtenir les statistiques du tableau de bord avec cache optimisé
   */
  async getDashboardStats(): Promise<DashboardStats> {
    const cacheKey = 'dashboard:stats';
    const cachedStats = await this.redis.get<DashboardStats>(cacheKey);

    if (cachedStats) {
      this.logger.log('Stats récupérées depuis le cache');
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

    // ==================== USERS ====================
    const [
      totalUsers,
      activeUsers,
      newUsersThisMonth,
      usersByRole,
      loginHistory,
    ] = await Promise.all([
      this.prisma.user.count({ where: { isDeleted: false } }),
      this.prisma.user.count({ where: { isDeleted: false, isActive: true } }),
      this.prisma.user.count({
        where: {
          isDeleted: false,
          createdAt: { gte: startOfMonth },
        },
      }),
      this.prisma.user.groupBy({
        by: ['role'],
        _count: { role: true },
        where: { isDeleted: false },
      }),
      this.prisma.loginHistory.findMany({
        where: { loginAt: { gte: startOfMonth } },
      }),
    ]);

    const loginRate = activeUsers > 0 ? loginHistory.length / activeUsers : 0;
    const retentionRate = totalUsers > 0 ? activeUsers / totalUsers : 0;

    // ==================== ORDERS ====================
    const [
      totalOrders,
      todayOrders,
      monthOrders,
      ordersByStatus,
      orderRevenue,
    ] = await Promise.all([
      this.prisma.order.count({ where: { isDeleted: false } }),
      this.prisma.order.count({
        where: {
          isDeleted: false,
          createdAt: { gte: startOfDay },
        },
      }),
      this.prisma.order.count({
        where: {
          isDeleted: false,
          createdAt: { gte: startOfMonth },
        },
      }),
      this.prisma.order.groupBy({
        by: ['orderStatus'],
        _count: { orderStatus: true },
        where: { isDeleted: false },
      }),
      this.prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { isDeleted: false },
      }),
    ]);

    const averageOrderValue =
      totalOrders > 0 ? (orderRevenue._sum.totalAmount || 0) / totalOrders : 0;

    // ==================== PRODUCTS ====================
    const [
      totalProducts,
      activeProducts,
      lowStock,
      outOfStock,
      productStats,
      categories,
    ] = await Promise.all([
      this.prisma.product.count({ where: { isDeleted: false } }),
      this.prisma.product.count({
        where: { isDeleted: false, isActive: true },
      }),
      this.prisma.product.count({
        where: {
          isDeleted: false,
          isActive: true,
          stockQuantity: { lt: 10 },
        },
      }),
      this.prisma.product.count({
        where: {
          isDeleted: false,
          isActive: true,
          stockQuantity: { lte: 0 },
        },
      }),
      this.prisma.product.aggregate({
        _avg: { price: true },
        where: { isDeleted: false, isActive: true },
      }),
      this.prisma.category.findMany({
        include: {
          products: {
            where: { isDeleted: false, isActive: true },
          },
        },
      }),
    ]);

    const topCategories = categories
      .filter((cat) => cat.products.length > 0)
      .reduce(
        (acc, cat) => {
          acc[cat.name] = cat.products.length;
          return acc;
        },
        {} as Record<string, number>,
      );

    // ==================== REVENUE ====================
    const [
      todayRevenue,
      monthRevenue,
      yearRevenue,
      pendingRevenue,
      lastMonthRevenue,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: {
          isDeleted: false,
          createdAt: { gte: startOfDay },
        },
      }),
      this.prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: {
          isDeleted: false,
          createdAt: { gte: startOfMonth },
        },
      }),
      this.prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: {
          isDeleted: false,
          createdAt: { gte: startOfYear },
        },
      }),
      this.prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: {
          isDeleted: false,
          orderStatus: 'PENDING',
        },
      }),
      this.prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: {
          isDeleted: false,
          createdAt: {
            gte: new Date(now.getFullYear(), now.getMonth() - 1, 1),
            lt: startOfMonth,
          },
        },
      }),
    ]);

    const growthRate =
      lastMonthRevenue._sum.totalAmount && lastMonthRevenue._sum.totalAmount > 0
        ? (((monthRevenue._sum.totalAmount || 0) -
            lastMonthRevenue._sum.totalAmount) /
            lastMonthRevenue._sum.totalAmount) *
          100
        : 0;

    // ==================== CARTS ====================
    const [totalCarts, activeCarts, abandonedCarts, cartValue] =
      await Promise.all([
        this.prisma.cart.count(),
        this.prisma.cart.count({
          where: { status: CartStatus.ACTIVE },
        }),
        this.prisma.cart.count({
          where: {
            status: CartStatus.ACTIVE,
            lastActivity: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
          },
        }),
        this.prisma.cart.aggregate({
          _sum: { totalAmount: true },
          where: { status: CartStatus.ACTIVE },
        }),
      ]);

    // ==================== NOTIFICATIONS ====================
    const [
      totalNotifications,
      sentNotifications,
      pendingNotifications,
      failedNotifications,
      readNotifications,
    ] = await Promise.all([
      this.prisma.notification.count(),
      this.prisma.notification.count({
        where: { status: NotificationStatus.SENT },
      }),
      this.prisma.notification.count({
        where: { status: NotificationStatus.PENDING },
      }),
      this.prisma.notification.count({
        where: { status: NotificationStatus.FAILED },
      }),
      this.prisma.notification.count({
        where: { isRead: true },
      }),
    ]);

    // ==================== CONTACTS ====================
    const [
      totalContacts,
      pendingContacts,
      respondedContacts,
      contactResponseTimes,
    ] = await Promise.all([
      this.prisma.contact.count({ where: { isDeleted: false } }),
      this.prisma.contact.count({
        where: { isDeleted: false, isRead: false },
      }),
      this.prisma.contact.count({
        where: { isDeleted: false, isRead: true, adminResponse: { not: null } },
      }),
      this.prisma.contact.findMany({
        where: {
          isDeleted: false,
          respondedAt: { not: null },
        },
        select: {
          createdAt: true,
          respondedAt: true,
        },
      }),
    ]);

    const avgResponseTime =
      contactResponseTimes.length > 0
        ? contactResponseTimes.reduce((sum, contact) => {
            const responseTime =
              contact.respondedAt!.getTime() - contact.createdAt.getTime();
            return sum + responseTime;
          }, 0) /
          contactResponseTimes.length /
          (1000 * 60 * 60)
        : 0;

    // ==================== REVIEWS ====================
    const [totalReviews, reviewStats, recentReviews] = await Promise.all([
      this.prisma.review.count(),
      this.prisma.review.aggregate({
        _avg: { rating: true },
        where: { isVisible: true },
      }),
      this.prisma.review.count({
        where: {
          isVisible: true,
          createdAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    const ratingDistribution = await this.prisma.review
      .groupBy({
        by: ['rating'],
        _count: { rating: true },
        where: { isVisible: true },
      })
      .then((results) =>
        results.reduce(
          (acc, item) => {
            acc[item.rating] = item._count.rating;
            return acc;
          },
          {} as Record<number, number>,
        ),
      );

    // ==================== STOCK ====================
    const [stockValue, stockAlerts, stockMovements, criticalStock] =
      await Promise.all([
        this.prisma.product.aggregate({
          _sum: { stockQuantity: true },
          where: { isDeleted: false, isActive: true },
        }),
        this.prisma.stockAlert.count({
          where: { isResolved: false },
        }),
        this.prisma.stockMovement.count({
          where: {
            createdAt: { gte: startOfDay },
          },
        }),
        this.prisma.product.count({
          where: {
            isDeleted: false,
            isActive: true,
            stockQuantity: { lte: 5 },
          },
        }),
      ]);

    const stats: DashboardStats = {
      users: {
        total: totalUsers,
        active: activeUsers,
        newThisMonth: newUsersThisMonth,
        byRole: usersByRole.reduce(
          (acc, item) => {
            acc[item.role] = item._count.role;
            return acc;
          },
          {} as Record<string, number>,
        ),
        loginRate,
        retentionRate,
      },
      orders: {
        total: totalOrders,
        today: todayOrders,
        thisMonth: monthOrders,
        byStatus: ordersByStatus.reduce(
          (acc, item) => {
            acc[item.orderStatus] = item._count.orderStatus;
            return acc;
          },
          {} as Record<string, number>,
        ),
        averageOrderValue,
        conversionRate: totalCarts > 0 ? totalOrders / totalCarts : 0,
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock,
        outOfStock,
        topCategories,
        averagePrice: productStats._avg.price || 0,
      },
      revenue: {
        today: todayRevenue._sum.totalAmount || 0,
        thisMonth: monthRevenue._sum.totalAmount || 0,
        thisYear: yearRevenue._sum.totalAmount || 0,
        pending: pendingRevenue._sum.totalAmount || 0,
        growthRate,
      },
      carts: {
        total: totalCarts,
        active: activeCarts,
        abandoned: abandonedCarts,
        conversionRate: totalCarts > 0 ? totalOrders / totalCarts : 0,
        totalValue: cartValue._sum.totalAmount || 0,
      },
      notifications: {
        total: totalNotifications,
        sent: sentNotifications,
        pending: pendingNotifications,
        failed: failedNotifications,
        readRate:
          totalNotifications > 0 ? readNotifications / totalNotifications : 0,
      },
      contacts: {
        total: totalContacts,
        pending: pendingContacts,
        responded: respondedContacts,
        responseRate: totalContacts > 0 ? respondedContacts / totalContacts : 0,
        avgResponseTime,
      },
      reviews: {
        total: totalReviews,
        averageRating: reviewStats._avg.rating || 0,
        ratingDistribution,
        recentCount: recentReviews,
      },
      stock: {
        totalValue: stockValue._sum.stockQuantity || 0,
        alertsCount: stockAlerts,
        movementsToday: stockMovements,
        criticalProducts: criticalStock,
      },
    };

    await this.redis.set(cacheKey, stats, 300);
    return stats;
  }

  /**
   * Obtenir un rapport de ventes sur N jours
   */
  async getSalesReport(days: number = 30): Promise<SalesReport[]> {
    const cacheKey = `sales_report_${days}`;
    const cachedReport = await this.redis.get<SalesReport[]>(cacheKey);

    if (cachedReport) {
      this.logger.log('Rapport de ventes récupéré depuis le cache');
      return cachedReport;
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const orders = await this.prisma.order.findMany({
      where: {
        isDeleted: false,
        createdAt: { gte: startDate },
        paymentStatus: PaymentStatus.PAID,
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const grouped = orders.reduce(
      (acc, order) => {
        const date = order.createdAt.toISOString().split('T')[0];
        if (!acc[date]) {
          acc[date] = { orders: 0, revenue: 0 };
        }
        acc[date].orders++;
        acc[date].revenue += order.totalAmount;
        return acc;
      },
      {} as Record<string, { orders: number; revenue: number }>,
    );

    const report = Object.entries(grouped)
      .map(([date, data]) => ({
        date,
        orders: data.orders,
        revenue: data.revenue,
        averageOrderValue: data.orders > 0 ? data.revenue / data.orders : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    await this.redis.set(cacheKey, report, 3600);
    this.logger.log('Rapport de ventes calculé et mis en cache');

    return report;
  }

  /**
   * Statistiques des produits les plus vendus
   */
  async getTopProducts(limit: number = 10) {
    const products = await this.prisma.product.findMany({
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

    return products.map((p) => ({
      id: p.id,
      name: p.name,
      totalSold: p.totalSold,
      averageRating: p.averageRating,
      companyName: p.managerProfile?.companyName ?? null,
    }));
  }

  /**
   * Statistiques des managers
   */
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

  // ==================== MANAGER DASHBOARD ====================
  // analytics.service.ts - getManagerDashboard

  async getManagerDashboard(
    managerId: string,
    user: CurrentUser,
    period?: { from: Date; to: Date },
  ): Promise<ManagerDashboardStats> {
    // Valider que l'utilisateur courant a le droit d'accéder à ces données
    this.validateManagerPerimetre(managerId, user);

    // ✅ Ajouter une vérification que managerId n'est pas undefined/null
    if (!managerId) {
      throw new BadRequestException('managerId est requis');
    }

    const manager = await this.prisma.managerProfile.findUnique({
      where: { id: managerId }, // ✅ Maintenant managerId est défini
    });

    if (!manager) {
      throw new ForbiddenException('Manager non trouvé');
    }

    const cacheKey = `manager_dashboard_${managerId}_${period?.from?.getTime() || 'all'}`;
    const cached = await this.redis.get<ManagerDashboardStats>(cacheKey);
    if (cached) {
      return cached;
    }

    const stats = await this.calculateManagerStats(managerId, period);
    await this.redis.set(cacheKey, stats, 900);

    return stats;
  }
  /**
   * Calculer les statistiques du manager avec filtres appropriés
   */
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

    // ==================== REVENUE ====================
    const [revenueResult, todayRevenue, thisMonthRevenue, thisYearRevenue] =
      await Promise.all([
        this.prisma.order.aggregate({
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
        }),
        this.prisma.order.aggregate({
          where: {
            createdAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0)),
            },
            items: {
              some: {
                product: {
                  managerProfileId: managerId,
                },
              },
            },
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: {
            createdAt: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
            },
            items: {
              some: {
                product: {
                  managerProfileId: managerId,
                },
              },
            },
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: {
            createdAt: {
              gte: new Date(new Date().getFullYear(), 0, 1),
            },
            items: {
              some: {
                product: {
                  managerProfileId: managerId,
                },
              },
            },
          },
          _sum: { totalAmount: true },
        }),
      ]);

    const ca = revenueResult._sum.totalAmount || 0;
    const caToday = todayRevenue._sum.totalAmount || 0;
    const caThisMonth = thisMonthRevenue._sum.totalAmount || 0;
    const caThisYear = thisYearRevenue._sum.totalAmount || 0;

    // ==================== ORDERS ====================
    const orderStats = await this.prisma.order.aggregate({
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

    const totalOrders = orderStats._count.id || 0;
    const averageOrderValue =
      totalOrders > 0 ? (orderStats._sum.totalAmount || 0) / totalOrders : 0;

    // ==================== CARTS ====================
    const totalCarts = await this.prisma.cart.count({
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

    const conversionRate = totalCarts > 0 ? totalOrders / totalCarts : 0;

    // ==================== TOP PRODUCTS ====================
    const topProducts = await this.prisma.product.findMany({
      where: {
        managerProfileId: managerId,
      },
      orderBy: { totalSold: 'desc' },
      take: 10,
      select: {
        id: true,
        name: true,
        totalSold: true,
        price: true,
      },
    });

    const topProductsWithRevenue = topProducts.map((product) => ({
      id: product.id,
      name: product.name,
      totalSold: product.totalSold,
      revenue: product.totalSold * product.price,
    }));

    // ==================== STOCK ====================
    const totalStockValue = await this.prisma.product.aggregate({
      where: { managerProfileId: managerId },
      _sum: { stockQuantity: true },
    });

    const lowStockCount = await this.prisma.product.count({
      where: {
        managerProfileId: managerId,
        stockQuantity: { lt: 10 },
      },
    });

    const criticalStockCount = await this.prisma.product.count({
      where: {
        managerProfileId: managerId,
        isActive: true,
        isDeleted: false,
        stockQuantity: { lte: 5 },
      },
    });

    // ==================== STOCK EVOLUTION ====================
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const stockMovements = await this.prisma.stockMovement.findMany({
      where: {
        product: { managerProfileId: managerId },
        createdAt: { gte: thirtyDaysAgo },
      },
      orderBy: { createdAt: 'asc' },
      select: {
        createdAt: true,
        newStock: true,
      },
    });

    const stockByDay = new Map<string, number>();

    for (const movement of stockMovements) {
      const date = movement.createdAt.toISOString().split('T')[0];
      stockByDay.set(date, movement.newStock);
    }

    const stockEvolution = Array.from(stockByDay.entries())
      .map(([date, quantity]) => ({ date, quantity }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // ==================== SATISFACTION ====================
    const satisfactionStats = await this.prisma.review.aggregate({
      where: {
        product: {
          managerProfileId: managerId,
        },
        isVisible: true,
      },
      _avg: { rating: true },
      _count: { rating: true },
    });

    const ratings = await this.prisma.review.groupBy({
      by: ['rating'],
      _count: { rating: true },
      where: {
        product: {
          managerProfileId: managerId,
        },
        isVisible: true,
      },
    });

    const totalRatings = ratings.reduce((sum, r) => sum + r._count.rating, 0);
    const averageRating = satisfactionStats._avg.rating || 0;
    const ratingDistribution = ratings.reduce(
      (acc, r) => {
        acc[r.rating] = r._count.rating;
        return acc;
      },
      {} as Record<number, number>,
    );

    // ==================== COMMISSIONS ====================
    const commissions = await this.prisma.commission.findMany({
      where: { managerProfileId: managerId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const lastCommission = commissions[0];
    const totalCommissionAmount = commissions.reduce(
      (sum, c) => sum + c.commissionAmount,
      0,
    );

    return {
      revenue: {
        total: ca,
        today: caToday,
        thisMonth: caThisMonth,
        thisYear: caThisYear,
      },
      orders: {
        total: totalOrders,
        today:
          caToday > 0 && averageOrderValue > 0
            ? Math.ceil(caToday / averageOrderValue)
            : 0,
        thisMonth:
          caThisMonth > 0 && averageOrderValue > 0
            ? Math.ceil(caThisMonth / averageOrderValue)
            : 0,
        averageOrderValue,
      },
      conversion: {
        cartToOrderRate: conversionRate,
        totalCarts,
        totalOrders,
      },
      topProducts: topProductsWithRevenue,
      stock: {
        totalValue: totalStockValue._sum.stockQuantity || 0,
        lowStockCount,
        criticalStockCount,
        evolution: stockEvolution,
      },
      satisfaction: {
        averageRating,
        totalRatings,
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

  /**
   * Récupérer les commissions spécifiques d'un manager avec classement et commissions en attente
   * @param managerId - ID du profil manager (managerProfileId)
   * @param period - Période (day, week, month, year, all)
   */
  async getManagerCommissions(managerId: string, period: string = 'month') {
    // ✅ Vérifier que managerId est valide
    if (!managerId) {
      throw new BadRequestException('managerId est requis');
    }

    // 1. Vérifier que le manager existe via son ID de profil
    const manager = await this.prisma.managerProfile.findUnique({
      where: { id: managerId },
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

    if (!manager) {
      throw new NotFoundException(`Manager avec l'ID ${managerId} non trouvé`);
    }

    // 2. Définir la plage de dates selon la période
    const dateRange = this.getDateRangeForPeriod(period);

    // 3. Récupérer les produits du manager
    const products = await this.prisma.product.findMany({
      where: {
        managerProfileId: manager.id,
        isDeleted: false,
      },
      select: {
        id: true,
      },
    });

    const productIds = products.map((p) => p.id);

    if (productIds.length === 0) {
      return {
        managerId: manager.userId,
        managerName:
          `${manager.user.firstName} ${manager.user.lastName}`.trim(),
        companyName: manager.companyName,
        commissionRate: manager.commissionRate || 10,
        period: period,
        totalSales: 0,
        totalCommission: 0,
        totalOrders: 0,
        averageCommissionPerOrder: 0,
        pendingOrders: 0,
        pendingSales: 0,
        pendingCommissions: 0,
        ranking: {
          rank: 0,
          totalManagers: 0,
          percentile: 0,
          topPerformers: [],
        },
        currency: 'EUR',
        calculatedAt: new Date(),
      };
    }

    // 4. Récupérer les commandes livrées (pour les commissions acquises)
    const deliveredOrderItems = await this.prisma.orderItem.findMany({
      where: {
        productId: { in: productIds },
        order: {
          createdAt: dateRange,
          orderStatus: 'DELIVERED',
          paymentStatus: 'PAID',
        },
      },
      include: {
        order: true,
        product: true,
      },
    });

    // 5. Récupérer les commandes en attente de paiement (commissions en attente)
    const pendingOrderItems = await this.prisma.orderItem.findMany({
      where: {
        productId: { in: productIds },
        order: {
          createdAt: dateRange,
          orderStatus: {
            in: ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED'],
          },
        },
      },
      include: {
        order: true,
        product: true,
      },
    });

    // 6. Grouper par commande pour les commissions acquises
    type DeliveredItem = (typeof deliveredOrderItems)[number];
    const deliveredOrdersMap = new Map<string, DeliveredItem[]>();
    let totalSales = 0;
    let totalCommission = 0;
    const commissionRate = manager.commissionRate || 10;

    for (const item of deliveredOrderItems) {
      const orderId = item.orderId;

      if (!deliveredOrdersMap.has(orderId)) {
        deliveredOrdersMap.set(orderId, []);
      }

      deliveredOrdersMap.get(orderId)!.push(item);
    }

    for (const items of deliveredOrdersMap.values()) {
      let orderTotal = 0;

      for (const item of items) {
        orderTotal += item.unitPrice * item.quantity;
      }

      const orderCommission = (orderTotal * commissionRate) / 100;
      totalSales += orderTotal;
      totalCommission += orderCommission;
    }

    // 7. Calculer les commissions en attente
    type PendingItem = (typeof pendingOrderItems)[number];
    const pendingOrdersMap = new Map<string, PendingItem[]>();
    let pendingSales = 0;
    let pendingCommissions = 0;

    for (const item of pendingOrderItems) {
      const orderId = item.orderId;

      if (!pendingOrdersMap.has(orderId)) {
        pendingOrdersMap.set(orderId, []);
      }

      pendingOrdersMap.get(orderId)!.push(item);
    }

    for (const items of pendingOrdersMap.values()) {
      let orderTotal = 0;

      for (const item of items) {
        orderTotal += item.unitPrice * item.quantity;
      }

      const orderCommission = (orderTotal * commissionRate) / 100;
      pendingSales += orderTotal;
      pendingCommissions += orderCommission;
    }

    // 8. Calculer le classement du manager
    const ranking = await this.getManagerRanking(manager.id, period);

    // 9. Retourner les résultats
    return {
      managerId: manager.userId,
      managerName: `${manager.user.firstName} ${manager.user.lastName}`.trim(),
      companyName: manager.companyName,
      commissionRate: commissionRate,
      period: period,
      // Commissions acquises (commandes livrées)
      totalSales: Math.round(totalSales * 100) / 100,
      totalCommission: Math.round(totalCommission * 100) / 100,
      totalOrders: deliveredOrdersMap.size,
      averageCommissionPerOrder:
        deliveredOrdersMap.size > 0
          ? Math.round((totalCommission / deliveredOrdersMap.size) * 100) / 100
          : 0,
      // Commissions en attente (commandes en cours)
      pendingOrders: pendingOrdersMap.size,
      pendingSales: Math.round(pendingSales * 100) / 100,
      pendingCommissions: Math.round(pendingCommissions * 100) / 100,
      // Classement
      ranking: ranking,
      currency: 'EUR',
      calculatedAt: new Date(),
    };
  }

  /**
   * Obtenir la plage de dates selon la période
   */
  private getDateRangeForPeriod(period: string): { gte: Date; lte?: Date } {
    const now = new Date();
    const start = new Date();

    switch (period) {
      case 'day':
        start.setHours(0, 0, 0, 0);
        return { gte: start };
      case 'week':
        start.setDate(now.getDate() - 7);
        return { gte: start };
      case 'month':
        start.setMonth(now.getMonth() - 1);
        return { gte: start };
      case 'year':
        start.setFullYear(now.getFullYear() - 1);
        return { gte: start };
      case 'all':
      default:
        return { gte: new Date(0) };
    }
  }

  /**
   * Obtenir le classement du manager parmi tous les managers
   */
  private async getManagerRanking(
    managerProfileId: string,
    period: string,
  ): Promise<{
    rank: number;
    totalManagers: number;
    percentile: number;
    topPerformers: Array<{ name: string; commission: number }>;
  }> {
    const dateRange = this.getDateRangeForPeriod(period);

    // Récupérer tous les managers avec leurs profils
    const allManagers = await this.prisma.managerProfile.findMany({
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        products: {
          where: { isDeleted: false },
          select: { id: true },
        },
      },
    });

    // Calculer les commissions pour chaque manager
    const managerCommissions = [];

    for (const mgr of allManagers) {
      const productIds = mgr.products.map((p) => p.id);

      if (productIds.length === 0) {
        managerCommissions.push({
          managerId: mgr.id,
          managerName: `${mgr.user.firstName} ${mgr.user.lastName}`.trim(),
          commission: 0,
        });
        continue;
      }

      const orderItems = await this.prisma.orderItem.findMany({
        where: {
          productId: { in: productIds },
          order: {
            createdAt: dateRange,
            orderStatus: 'DELIVERED',
            paymentStatus: 'PAID',
          },
        },
        include: {
          order: true,
        },
      });

      // Grouper par commande
      type OrderItemEntry = (typeof orderItems)[number];
      const ordersMap = new Map<string, OrderItemEntry[]>();
      for (const item of orderItems) {
        if (!ordersMap.has(item.orderId)) {
          ordersMap.set(item.orderId, []);
        }
        ordersMap.get(item.orderId)!.push(item);
      }

      let totalSales = 0;
      for (const items of ordersMap.values()) {
        let orderTotal = 0;
        for (const item of items) {
          orderTotal += item.quantity * item.unitPrice;
        }
        totalSales += orderTotal;
      }

      const commission = (totalSales * (mgr.commissionRate || 10)) / 100;

      managerCommissions.push({
        managerId: mgr.id,
        managerName: `${mgr.user.firstName} ${mgr.user.lastName}`.trim(),
        commission: commission,
      });
    }

    // Trier par commission décroissante
    managerCommissions.sort((a, b) => b.commission - a.commission);

    // Trouver le rang du manager actuel
    const rank =
      managerCommissions.findIndex((m) => m.managerId === managerProfileId) + 1;
    const totalManagers = managerCommissions.length;
    const percentile =
      totalManagers > 0 ? ((totalManagers - rank) / totalManagers) * 100 : 0;

    // Top 5 performers
    const topPerformers = managerCommissions.slice(0, 5).map((m) => ({
      name: m.managerName,
      commission: Math.round(m.commission * 100) / 100,
    }));

    return {
      rank: rank,
      totalManagers: totalManagers,
      percentile: Math.round(percentile * 100) / 100,
      topPerformers: topPerformers,
    };
  }

  /**
   * Calculer les métriques de revenus pour un manager
   */
  async getRevenueCalculation(
    managerId: string,
    user: CurrentUser,
    period?: { from: Date; to: Date },
  ): Promise<RevenueCalculation> {
    // Valider que l'utilisateur courant a le droit d'accéder à ces données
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

    return {
      ca,
      averageOrderValue,
      conversionRate,
    };
  }

  /**
   * Récupérer toutes les commissions (Admin)
   */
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
    // Valider le périmètre si l'utilisateur courant est un MANAGER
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
        (sum: number, c) => sum + c.commissionAmount,
        0,
      ),
    };

    return { commissions: formattedCommissions, summary };
  }

  /**
   * Exporter les données du manager (PDF/CSV)
   * Valide que l'utilisateur courant a le droit d'exporter ces données
   * Version avec idempotence : vérifie si un job identique a été créé récemment
   */
  async exportManagerData(
    managerId: string,
    user: CurrentUser,
    format: 'PDF' | 'CSV',
    period?: { from: Date; to: Date },
  ): Promise<string> {
    // Valider que l'utilisateur courant a le droit d'accéder à ces données
    this.validateManagerPerimetre(managerId, user);

    const manager = await this.prisma.managerProfile.findUnique({
      where: { id: managerId },
    });

    if (!manager) {
      throw new ForbiddenException('Manager non trouvé');
    }

    // Vérifier si un job d'export identique a été créé récemment (idempotence)
    const recentJobKey = `export_job_recent:${managerId}:${format}:${period?.from?.getTime() ?? 'all'}:${period?.to?.getTime() ?? 'all'}`;
    const existingJobId = await this.redis.get<string>(recentJobKey);

    if (existingJobId) {
      this.logger.log(
        `Returning existing recent export job ${existingJobId} for manager ${managerId}`,
      );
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

    // Mettre en cache l'ID du job pour 60 secondes (évite les doublons)
    await this.redis.set(recentJobKey, jobId, 60);

    this.logger.log(`Job d'export créé pour le manager ${managerId}: ${jobId}`);
    return jobId;
  }

  /**
   * Génère les commissions pour tous les managers actifs (Cron tous les 14 jours)
   */
  async generateCommissionsForAllManagers(): Promise<void> {
    const now = new Date();
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    // Récupérer tous les managers actifs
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

    for (const manager of activeManagers) {
      await this.generateCommissionForManager(manager, fourteenDaysAgo, now);
    }
  }

  /**
   * Génère une commission pour un manager spécifique
   */
  private async generateCommissionForManager(
    manager: any,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<void> {
    const now = new Date();

    // Calculer les ventes du manager sur la période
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

    // Ne créer une commission que si des ventes existent
    if (totalSales === 0) {
      return;
    }

    const commissionRate = manager.commissionRate || 10;
    const commissionAmount =
      Math.round(((totalSales * commissionRate) / 100) * 100) / 100;
    const dueDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    // Créer la commission
    const commission = await this.prisma.commission.create({
      data: {
        managerProfileId: manager.id,
        periodStart,
        periodEnd,
        totalSales,
        commissionRate,
        commissionAmount,
        orderCount,
        dueDate,
        status: 'PENDING',
      },
    });

    // Envoyer notification au manager
    await this.notificationsService.createSystemNotification(
      manager.user.id,
      'Nouvelle commission générée',
      `Une commission de ${commissionAmount}€ a été générée pour la période du ${periodStart.toLocaleDateString()} au ${periodEnd.toLocaleDateString()}. Deadline de paiement: ${dueDate.toLocaleDateString()}.`,
    );

    // Envoyer email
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

    this.logger.log(
      `Commission générée pour manager ${manager.id}: ${commissionAmount}€`,
    );
  }

  /**
   * Envoie les rappels progressifs pour les commissions en attente (Cron quotidien)
   */
  async sendCommissionReminders(): Promise<void> {
    const now = new Date();

    // Récupérer les commissions PENDING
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

  /**
   * Envoie un rappel pour une commission spécifique selon les délais
   */
  private async sendReminderForCommission(
    commission: any,
    now: Date,
  ): Promise<void> {
    const daysSinceGeneration = Math.floor(
      (now.getTime() - commission.createdAt.getTime()) / (24 * 60 * 60 * 1000),
    );

    let reminderType: string;
    let message: string;
    let shouldIncrementReminder = false;

    if (daysSinceGeneration >= 14) {
      // J+14: Suspension automatique
      await this.prisma.commission.update({
        where: { id: commission.id },
        data: {
          status: 'SUSPENDED',
          suspendedAt: now,
          suspendedBy: 'system',
        },
      });

      await this.companyService.deactivateCompanyByManager(
        commission.managerProfile.user.id,
        `Suspension pour non-paiement de commission ${commission.commissionAmount}€`,
      );

      reminderType = 'suspension';
      message = `Votre company a été suspendue pour non-paiement de la commission de ${commission.commissionAmount}€ (période: ${commission.periodStart.toLocaleDateString()} - ${commission.periodEnd.toLocaleDateString()}).`;
    } else if (
      daysSinceGeneration >= 10 &&
      (commission.reminderCount || 0) < 3
    ) {
      // J+10: Avertissement urgent
      reminderType = 'urgent';
      message = ` URGENT: Votre commission de ${commission.commissionAmount}€ doit être payée avant le ${commission.dueDate.toLocaleDateString()} sous peine de suspension de votre company.`;
      shouldIncrementReminder = true;
    } else if (
      daysSinceGeneration >= 7 &&
      (commission.reminderCount || 0) < 2
    ) {
      // J+7: Deuxième rappel
      reminderType = 'reminder_2';
      message = `Rappel: Votre commission de ${commission.commissionAmount}€ doit être payée avant le ${commission.dueDate.toLocaleDateString()}.`;
      shouldIncrementReminder = true;
    } else if (
      daysSinceGeneration >= 3 &&
      (commission.reminderCount || 0) < 1
    ) {
      // J+3: Premier rappel
      reminderType = 'reminder_1';
      message = `Rappel: Une commission de ${commission.commissionAmount}€ vous est due pour la période du ${commission.periodStart.toLocaleDateString()} au ${commission.periodEnd.toLocaleDateString()}.`;
      shouldIncrementReminder = true;
    } else {
      return; // Pas de rappel nécessaire
    }

    if (shouldIncrementReminder) {
      await this.prisma.commission.update({
        where: { id: commission.id },
        data: {
          reminderCount: { increment: 1 },
          lastReminderAt: now,
        },
      });
    }

    // Envoyer notification
    await this.notificationsService.createSystemNotification(
      commission.managerProfile.user.id,
      `Commission - ${reminderType}`,
      message,
    );

    await this.mailService.sendCommissionReminderEmail(
      commission.managerProfile.user.email,
      {
        managerName: commission.managerProfile.user.firstName,
        companyName: commission.managerProfile.companyName,
        commissionAmount: Number(commission.commissionAmount),
        periodStart: commission.periodStart,
        periodEnd: commission.periodEnd,
        dueDate: commission.dueDate,
        reminderType: reminderType as
          | 'reminder_1'
          | 'reminder_2'
          | 'urgent'
          | 'suspension',
        daysOverdue: daysSinceGeneration,
        frontendUrl: this.configService.get<string>('FRONTEND_URL')!,
      },
    );

    this.logger.log(
      `Rappel ${reminderType} envoyé pour commission ${commission.id}`,
    );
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

    // Résoudre les deux périodes
    const { current, previous } = AnalyticsPeriodHelper.resolvePair(params);

    // Clé cache déterministe
    const cacheKey = `manager_comparison_${managerId}_${current.from.getTime()}_${current.to.getTime()}`;
    const cached = await this.redis.get<ManagerDashboardComparison>(cacheKey);
    if (cached) return cached;

    // Calculs en parallèle — aucune requête en double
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
      topProducts,
      stock: stockData,
    };

    await this.redis.set(cacheKey, result, 900); // 15 min
    return result;
  }

  // ─── Méthodes privées ─────────────────────────────────────────

  /**
   * Calcule les métriques comparables pour une période donnée.
   * Remplace calculateManagerStats pour les cas de comparaison.
   * L'ancienne méthode reste utilisée par getManagerDashboard (rétrocompat).
   */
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
      // CA + nb commandes sur la période
      this.prisma.order.aggregate({
        where: { ...dateFilter, ...productFilter },
        _sum: { totalAmount: true },
        _count: { id: true },
      }),

      // Paniers sur la période
      this.prisma.cart.count({
        where: {
          ...dateFilter,
          items: {
            some: { product: { managerProfileId: managerId } },
          },
        },
      }),

      // Satisfaction sur la période
      this.prisma.review.aggregate({
        where: {
          ...dateFilter,
          product: { managerProfileId: managerId },
          isVisible: true,
        },
        _avg: { rating: true },
        _count: { rating: true },
      }),

      // Commissions générées sur la période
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

  /**
   * Top produits — snapshot courant, non filtré par période
   * (cohérent avec le workflow : top produits = historique total des ventes)
   */
  private async getTopProductsForManager(managerId: string) {
    const products = await this.prisma.product.findMany({
      where: { managerProfileId: managerId, isDeleted: false },
      orderBy: { totalSold: 'desc' },
      take: 10,
      select: { id: true, name: true, totalSold: true, price: true },
    });

    return products.map((p) => ({
      id: p.id,
      name: p.name,
      totalSold: p.totalSold,
      revenue: p.totalSold * p.price,
    }));
  }

  /**
   * Snapshot stock — non filtré par période
   */
  private async getStockSnapshotForManager(managerId: string) {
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
    for (const m of movements) {
      stockByDay.set(m.createdAt.toISOString().split('T')[0], m.newStock);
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
}
