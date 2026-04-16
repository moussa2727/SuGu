import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { PaymentStatus } from '@prisma/client';
import { RedisService } from '../cache/redis.service';
import { QueueService } from '../queue/queue.service';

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

export interface SalesReport {
  date: string;
  orders: number;
  revenue: number;
  averageOrderValue: number;
}

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly queueService: QueueService,
  ) {}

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

    // Mettre en queue le calcul des stats en arrière-plan
    await this.queueService.addCriticalJob(
      {
        type: 'DASHBOARD_STATS',
        timestamp: new Date().toISOString(),
        cacheKey,
      },
      1,
    );

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Utilisateurs
    const [totalUsers, activeUsers, newUsersThisMonth, usersByRole] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { isActive: true, isDeleted: false } }),
        this.prisma.user.count({ where: { createdAt: { gte: startOfMonth } } }),
        this.prisma.user.groupBy({ by: ['role'], _count: { role: true } }),
      ]);

    // Commandes
    const [totalOrders, todayOrders, monthOrders, ordersByStatus] =
      await Promise.all([
        this.prisma.order.count(),
        this.prisma.order.count({
          where: { createdAt: { gte: startOfToday } },
        }),
        this.prisma.order.count({
          where: { createdAt: { gte: startOfMonth } },
        }),
        this.prisma.order.groupBy({
          by: ['orderStatus'],
          _count: { orderStatus: true },
        }),
      ]);

    // Produits
    const [totalProducts, activeProducts, lowStock, outOfStock] =
      await Promise.all([
        this.prisma.product.count(),
        this.prisma.product.count({
          where: { isActive: true, isDeleted: false },
        }),
        this.prisma.product.count({
          where: {
            isActive: true,
            isDeleted: false,
            stockQuantity: {
              lte: this.prisma.product.fields.lowStockThreshold,
            },
            isOutOfStock: false,
          },
        }),
        this.prisma.product.count({ where: { isOutOfStock: true } }),
      ]);

    // Revenus
    const [todayRevenue, monthRevenue, yearRevenue, pendingRevenue] =
      await Promise.all([
        this.prisma.order.aggregate({
          where: {
            createdAt: { gte: startOfToday },
            paymentStatus: PaymentStatus.PAID,
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: {
            createdAt: { gte: startOfMonth },
            paymentStatus: PaymentStatus.PAID,
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: {
            createdAt: { gte: new Date(now.getFullYear(), 0, 1) },
            paymentStatus: PaymentStatus.PAID,
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: { paymentStatus: PaymentStatus.PENDING },
          _sum: { totalAmount: true },
        }),
      ]);

    return {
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
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock,
        outOfStock,
      },
      revenue: {
        today: todayRevenue._sum.totalAmount ?? 0,
        thisMonth: monthRevenue._sum.totalAmount ?? 0,
        thisYear: yearRevenue._sum.totalAmount ?? 0,
        pending: pendingRevenue._sum.totalAmount ?? 0,
      },
    };

    const dashboardStats = {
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
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock,
        outOfStock,
      },
      revenue: {
        today: todayRevenue._sum.totalAmount ?? 0,
        thisMonth: monthRevenue._sum.totalAmount ?? 0,
        thisYear: yearRevenue._sum.totalAmount ?? 0,
        pending: pendingRevenue._sum.totalAmount ?? 0,
      },
    };

    // Mettre en cache les résultats pour 5 minutes
    await this.redis.set(cacheKey, dashboardStats, 300);
    this.logger.log('Stats calculées et mises en cache');

    return dashboardStats;
  }

  /**
   * Mettre à jour le cache des stats en arrière-plan
   */
  async updateDashboardStatsCache(cacheKey: string): Promise<void> {
    const stats = await this.calculateDashboardStats();
    await this.redis.set(cacheKey, stats, 300);
    this.logger.log('Cache des stats mis à jour en arrière-plan');
  }

  /**
   * Calcul des stats (extrait pour réutilisation)
   */
  private async calculateDashboardStats(): Promise<DashboardStats> {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Utilisateurs
    const [totalUsers, activeUsers, newUsersThisMonth, usersByRole] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { isActive: true, isDeleted: false } }),
        this.prisma.user.count({ where: { createdAt: { gte: startOfMonth } } }),
        this.prisma.user.groupBy({ by: ['role'], _count: { role: true } }),
      ]);

    // Commandes
    const [totalOrders, todayOrders, monthOrders, ordersByStatus] =
      await Promise.all([
        this.prisma.order.count(),
        this.prisma.order.count({
          where: { createdAt: { gte: startOfToday } },
        }),
        this.prisma.order.count({
          where: { createdAt: { gte: startOfMonth } },
        }),
        this.prisma.order.groupBy({
          by: ['orderStatus'],
          _count: { orderStatus: true },
        }),
      ]);

    // Produits
    const [totalProducts, activeProducts, lowStock, outOfStock] =
      await Promise.all([
        this.prisma.product.count(),
        this.prisma.product.count({
          where: { isActive: true, isDeleted: false },
        }),
        this.prisma.product.count({
          where: {
            isActive: true,
            isDeleted: false,
            stockQuantity: {
              lte: this.prisma.product.fields.lowStockThreshold,
            },
            isOutOfStock: false,
          },
        }),
        this.prisma.product.count({ where: { isOutOfStock: true } }),
      ]);

    // Revenus
    const [todayRevenue, monthRevenue, yearRevenue, pendingRevenue] =
      await Promise.all([
        this.prisma.order.aggregate({
          where: {
            createdAt: { gte: startOfToday },
            paymentStatus: PaymentStatus.PAID,
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: {
            createdAt: { gte: startOfMonth },
            paymentStatus: PaymentStatus.PAID,
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: {
            createdAt: { gte: new Date(now.getFullYear(), 0, 1) },
            paymentStatus: PaymentStatus.PAID,
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: { paymentStatus: PaymentStatus.PENDING },
          _sum: { totalAmount: true },
        }),
      ]);

    return {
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
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock,
        outOfStock,
      },
      revenue: {
        today: todayRevenue._sum.totalAmount ?? 0,
        thisMonth: monthRevenue._sum.totalAmount ?? 0,
        thisYear: yearRevenue._sum.totalAmount ?? 0,
        pending: pendingRevenue._sum.totalAmount ?? 0,
      },
    };
  }

  /**
   * Rapport de ventes par période avec cache
   */
  async getSalesReport(days: number = 30): Promise<SalesReport[]> {
    const cacheKey = `sales:report:${days}`;
    const cachedReport = await this.redis.get<SalesReport[]>(cacheKey);

    if (cachedReport) {
      this.logger.log('Rapport de ventes récupéré depuis le cache');
      return cachedReport;
    }

    // Mettre en queue le calcul du rapport
    await this.queueService.addCriticalJob(
      {
        type: 'SALES_REPORT',
        days,
        cacheKey,
      },
      2,
    );

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const orders = await this.prisma.order.findMany({
      where: {
        createdAt: { gte: startDate },
        paymentStatus: PaymentStatus.PAID,
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
    });

    // Grouper par date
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

    // Mettre en cache pour 1 heure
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
}
