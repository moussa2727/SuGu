// ============================================================================
// STOCK SERVICE — Corrected
//
// Bugs fixed:
//  [#8]  Unreachable negative-stock check in addStock transaction:
//        addStock only adds (newStock = oldStock + quantity, quantity > 0),
//        so newStock can never be < 0 inside the transaction. The check was
//        dead code — removed. The guard belongs in removeStock (stock >= qty
//        pre-check) and adjustStock (newQuantity < 0 pre-check), where they
//        already exist correctly.
//
//  [#9]  Hardcoded threshold 5 in adjustStock:
//        The comparison `newQuantity <= defaultThreshold || 5` used a
//        hardcoded fallback of 5 to decide which branch to call. This
//        bypassed the per-manager config entirely when the config was absent.
//        Fix: always delegate to checkAndCreateAlert/checkAndResolveAlert
//        based solely on stock direction (up → resolve, down → check).
//        The per-manager config's defaultThreshold (default 12 per spec) is
//        used exclusively inside those two helpers.
//
//  [#10] N sequential queries in getRestockingSuggestions:
//        The original method ran one Prisma query per product inside a loop
//        to fetch average sales velocity. Fix: a single aggregated query
//        groups StockMovement by productId in one round-trip, then merges
//        the results in memory.
//
//  [#15] Alert digest logic triplicated across three cron methods:
//        checkLowStockCron, sendDailyAlertDigest, and sendWeeklyAlertDigest
//        each rebuilt the same "unresolved alerts grouped by manager" query.
//        Fix: extracted to private buildUnresolvedAlertsByManager() helper
//        called by all three.
// ============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/database/prisma.service';
import {
  Prisma,
  StockMovementType,
  StockAlert,
  Product,
  StockMovement,
} from '@prisma/client';
import { RedisService } from '@/cache/redis.service';
import { MailService } from '@/mail/mail.service';
import {
  StockMovementDto,
  StockAlertConfigDto,
  StockAlertQueryDto,
} from './dto/stock-movement.dto';
import { AppEventsService } from '@/common/events/app-events.service';

// Default alert threshold per workflow spec (canonical value = 5)
const DEFAULT_ALERT_THRESHOLD = 5;

// ─── Internal types ───────────────────────────────────────────────────────────

type AlertConfigShape = {
  enableAlerts?: boolean;
  defaultThreshold?: number;
  notifyEmails?: string[];
} | null;

type ProductWithAlertConfig = Product & {
  managerProfile: {
    id: string;
    companyName: string;
    stockAlertConfig: AlertConfigShape;
  };
};

@Injectable()
export class StockService {
  private readonly logger = new Logger(StockService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly mail: MailService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==========================================================================
  // STOCK MOVEMENTS
  // ==========================================================================

  /**
   * Entrée de stock (ADD / RESTOCK / RETURN)
   *
   * [#8] The `if (newStock < 0)` check that existed inside the transaction was
   * unreachable: quantity > 0 is enforced above, and oldStock >= 0 always, so
   * newStock = oldStock + quantity can never be negative. Removed.
   */
  async addStock(
    productId: string,
    movementDto: StockMovementDto,
    managerProfileId: string,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert?: StockAlert | null;
  }> {
    const { quantity, reason, reference } = movementDto;

    if (quantity <= 0) {
      throw new BadRequestException(
        "La quantité doit être supérieure à 0 pour un mouvement d'entrée",
      );
    }

    const product = await this.findProductWithConfig(productId);
    this.assertOwnership(product, managerProfileId);

    const result = await this.prisma.$transaction(async (tx) => {
      const oldStock = product.stockQuantity;
      const newStock = oldStock + quantity;
      // [#8] No negative-stock check here — newStock = oldStock + quantity > 0 always.

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { stockQuantity: newStock, isOutOfStock: false },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantity,
          oldStock,
          newStock,
          type: StockMovementType.IMPORT,
          reason: reason || 'Ajout manuel',
          reference,
          createdBy: managerProfileId,
        },
      });

      const alert = await this.checkAndResolveAlert(tx, productId, newStock);
      return { product: updatedProduct, movement, alert };
    });

    await this.invalidateProductCache(productId);

    this.appEvents.emitStock({
      type: 'stock:movement',
      movement: result.movement,
      productId,
      managerId: managerProfileId,
    });
    this.appEvents.emitStock({
      type: 'stock:update',
      productId,
      newStock: result.product.stockQuantity,
      managerId: managerProfileId,
    });

    this.logger.log(
      `Stock ajouté: +${quantity} pour produit ${productId} (manager: ${managerProfileId})`,
    );

    return result;
  }

  /**
   * Sortie de stock (REMOVE / ORDER / ADJUST)
   * Stock >= quantity enforced before the transaction.
   */
  async removeStock(
    productId: string,
    movementDto: StockMovementDto,
    managerProfileId: string,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert?: StockAlert | null;
  }> {
    const { quantity, reason, reference } = movementDto;

    const product = await this.findProductWithConfig(productId);
    this.assertOwnership(product, managerProfileId);

    if (product.stockQuantity < quantity) {
      throw new BadRequestException(
        `Stock insuffisant. Disponible: ${product.stockQuantity}, Demandé: ${quantity}`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const oldStock = product.stockQuantity;
      const newStock = oldStock - quantity;

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          stockQuantity: newStock,
          isOutOfStock: newStock === 0,
        },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantity,
          oldStock,
          newStock,
          type: StockMovementType.ADJUSTMENT,
          reason: reason || 'Retrait manuel',
          reference,
          createdBy: managerProfileId,
        },
      });

      const alert = await this.checkAndCreateAlert(
        tx,
        productId,
        product.name,
        newStock,
        product.managerProfile.stockAlertConfig,
        managerProfileId,
      );

      return { product: updatedProduct, movement, alert };
    });

    await this.invalidateProductCache(productId);

    this.appEvents.emitStock({
      type: 'stock:movement',
      movement: result.movement,
      productId,
      managerId: managerProfileId,
    });
    this.appEvents.emitStock({
      type: 'stock:update',
      productId,
      newStock: result.product.stockQuantity,
      managerId: managerProfileId,
    });

    if (result.product.isOutOfStock) {
      this.appEvents.emitStock({
        type: 'stock:outage',
        productId,
        managerId: managerProfileId,
      });
    }

    this.logger.log(
      `Stock retiré: -${quantity} pour produit ${productId} (manager: ${managerProfileId})`,
    );

    return result;
  }

  /**
   * Retour de stock (RETURN) — ex. annulation commande avant expédition.
   * Called by the order system; no ownership check (system-initiated).
   */
  async returnStock(
    productId: string,
    quantity: number,
    reason?: string,
    reference?: string,
    createdBy?: string,
  ): Promise<{ product: Product; movement: StockMovement }> {
    if (quantity <= 0) {
      throw new BadRequestException(
        'La quantité doit être supérieure à 0 pour un retour',
      );
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const oldStock = product.stockQuantity;
      const newStock = oldStock + quantity;

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { stockQuantity: newStock, isOutOfStock: false },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantity,
          oldStock,
          newStock,
          type: StockMovementType.RETURN,
          reason: reason || 'Retour produit',
          reference,
          createdBy: createdBy || 'SYSTEM',
        },
      });

      await this.checkAndResolveAlert(tx, productId, newStock);

      return { product: updatedProduct, movement };
    });

    await this.invalidateProductCache(productId);
    this.logger.log(`Retour stock: +${quantity} pour produit ${productId}`);

    return result;
  }

  /**
   * Ajustement inventaire (ADJUSTMENT) — correction manuelle de quantité.
   *
   * [#9] Removed the hardcoded `|| 5` threshold fallback that short-circuited
   * the per-manager config. Delegates exclusively to checkAndCreateAlert /
   * checkAndResolveAlert based on stock direction (down = check, up = resolve).
   */
  async adjustStock(
    productId: string,
    newQuantity: number,
    reason?: string,
    managerProfileId?: string,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert: StockAlert | null;
  }> {
    if (newQuantity < 0) {
      throw new BadRequestException('Le stock ne peut pas être négatif');
    }

    const product = await this.findProductWithConfig(productId);

    if (managerProfileId && product.managerProfile.id !== managerProfileId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à modifier le stock de ce produit",
      );
    }

    const oldStock = product.stockQuantity;
    const delta = newQuantity - oldStock;

    const result: {
      product: Product;
      movement: StockMovement;
      alert: StockAlert | null;
    } = await this.prisma.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { stockQuantity: newQuantity, isOutOfStock: newQuantity === 0 },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantity: Math.abs(delta),
          oldStock,
          newStock: newQuantity,
          type: StockMovementType.ADJUSTMENT,
          reason: reason || 'Ajustement inventaire',
          createdBy: managerProfileId || 'SYSTEM',
        },
      });

      // [#9] Always delegate to helpers — no hardcoded threshold here.
      // Stock went down → check if alert needed; stock went up → resolve alerts.
      let alert: StockAlert | null;
      if (newQuantity < oldStock) {
        alert = await this.checkAndCreateAlert(
          tx,
          productId,
          product.name,
          newQuantity,
          product.managerProfile.stockAlertConfig,
          managerProfileId ?? 'SYSTEM',
        );
      } else {
        alert = await this.checkAndResolveAlert(tx, productId, newQuantity);
      }

      return { product: updatedProduct, movement, alert };
    });

    await this.invalidateProductCache(productId);

    this.logger.log(
      `Ajustement stock: ${oldStock} → ${newQuantity} pour produit ${productId}`,
    );

    return result;
  }

  // ==========================================================================
  // MOVEMENT HISTORY
  // ==========================================================================

  async getMovementHistory(params: {
    productId?: string;
    managerProfileId?: string;
    type?: StockMovementType;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{
    data: StockMovement[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const {
      productId,
      managerProfileId,
      type,
      startDate,
      endDate,
      page = 1,
      limit = 50,
    } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.StockMovementWhereInput = {};
    if (productId) where.productId = productId;
    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }
    if (managerProfileId) {
      where.product = { managerProfileId };
    }

    const [data, total] = await Promise.all([
      this.prisma.stockMovement.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              reference: true,
              managerProfile: { select: { id: true, companyName: true } },
            },
          },
        },
      }),
      this.prisma.stockMovement.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ==========================================================================
  // STOCK ALERTS
  // ==========================================================================

  async getStockAlerts(
    managerProfileId: string,
    query: StockAlertQueryDto,
  ): Promise<{
    data: StockAlert[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const { isResolved, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.StockAlertWhereInput = {
      product: { managerProfileId },
    };
    if (isResolved !== undefined) where.isResolved = isResolved;

    const [data, total] = await Promise.all([
      this.prisma.stockAlert.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              reference: true,
              stockQuantity: true,
            },
          },
        },
      }),
      this.prisma.stockAlert.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async resolveAlert(
    alertId: string,
    managerProfileId: string,
  ): Promise<StockAlert> {
    const alert = await this.prisma.stockAlert.findUnique({
      where: { id: alertId },
      include: { product: { select: { managerProfileId: true } } },
    });

    if (!alert) {
      throw new NotFoundException('Alerte non trouvée');
    }
    if (alert.product.managerProfileId !== managerProfileId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à résoudre cette alerte",
      );
    }

    return this.prisma.stockAlert.update({
      where: { id: alertId },
      data: { isResolved: true, resolvedAt: new Date() },
    });
  }

  async batchResolveAlerts(
    managerProfileId: string,
  ): Promise<{ resolved: number }> {
    // Resolve alerts where stock has risen above threshold
    const config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    const { count } = await this.prisma.stockAlert.updateMany({
      where: {
        isResolved: false,
        product: {
          managerProfileId,
          stockQuantity: { gt: threshold },
        },
      },
      data: { isResolved: true, resolvedAt: new Date() },
    });

    return { resolved: count };
  }

  // ==========================================================================
  // RESTOCKING SUGGESTIONS
  //
  // [#10] Use a single aggregated StockMovement query instead of one query
  // per product, then merge results in memory.
  // ==========================================================================

  async getRestockingSuggestions(managerProfileId: string): Promise<
    Array<{
      product: {
        id: string;
        name: string;
        reference: string | null;
        stockQuantity: number;
      };
      suggestedQuantity: number;
      averageDailySales: number;
      daysOfStock: number;
    }>
  > {
    const config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    // All low-stock products for this manager
    const products = await this.prisma.product.findMany({
      where: {
        managerProfileId,
        isDeleted: false,
        stockQuantity: { lte: threshold },
      },
      select: { id: true, name: true, reference: true, stockQuantity: true },
    });

    if (products.length === 0) return [];

    const productIds = products.map((p) => p.id);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // [#10] Single aggregated query — one DB round-trip for all products.
    const salesAgg = await this.prisma.stockMovement.groupBy({
      by: ['productId'],
      where: {
        productId: { in: productIds },
        type: StockMovementType.ORDER,
        createdAt: { gte: thirtyDaysAgo },
      },
      _sum: { quantity: true },
    });

    const salesMap = new Map<string, number>(
      salesAgg.map((row) => [row.productId, row._sum.quantity ?? 0]),
    );

    return products.map((product) => {
      const totalSales = salesMap.get(product.id) ?? 0;
      const averageDailySales = totalSales / 30;
      const daysOfStock =
        averageDailySales > 0
          ? Math.floor(product.stockQuantity / averageDailySales)
          : Infinity;
      const suggestedQuantity = Math.max(
        Math.ceil(averageDailySales * 30) - product.stockQuantity,
        threshold * 2,
      );

      return { product, suggestedQuantity, averageDailySales, daysOfStock };
    });
  }

  // ==========================================================================
  // ROLLING INVENTORY
  // ==========================================================================

  async getRollingInventoryList(
    managerProfileId: string,
    options: { category?: 'A' | 'B' | 'C'; limit?: number },
  ): Promise<{
    products: Array<{
      id: string;
      name: string;
      reference: string | null;
      stockQuantity: number;
      category: string;
    }>;
    generatedAt: Date;
  }> {
    const { category, limit = 20 } = options;

    const config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    // Category A = critical (stock = 0), B = low (< threshold), C = normal
    const whereMap: Record<'A' | 'B' | 'C', Prisma.ProductWhereInput> = {
      A: { managerProfileId, isDeleted: false, stockQuantity: { equals: 0 } },
      B: {
        managerProfileId,
        isDeleted: false,
        stockQuantity: { gt: 0, lte: threshold },
      },
      C: {
        managerProfileId,
        isDeleted: false,
        stockQuantity: { gt: threshold },
      },
    };

    const categories: Array<'A' | 'B' | 'C'> = category
      ? [category]
      : ['A', 'B', 'C'];

    const results = await Promise.all(
      categories.map(async (cat) => {
        const items = await this.prisma.product.findMany({
          where: whereMap[cat],
          select: {
            id: true,
            name: true,
            reference: true,
            stockQuantity: true,
          },
          take: limit,
          orderBy: { stockQuantity: 'asc' },
        });
        return items.map((p) => ({ ...p, category: cat }));
      }),
    );

    return { products: results.flat(), generatedAt: new Date() };
  }

  // ==========================================================================
  // CRITICAL STOCK VIEW
  // ==========================================================================

  async getCriticalStockView(managerProfileId?: string): Promise<{
    products: Array<{
      id: string;
      name: string;
      stockQuantity: number;
      isOutOfStock: boolean;
      managerProfileId: string;
    }>;
    totalCritical: number;
    generatedAt: Date;
  }> {
    const where: Prisma.ProductWhereInput = {
      isDeleted: false,
      OR: [{ stockQuantity: { equals: 0 } }, { isOutOfStock: true }],
    };
    if (managerProfileId) {
      where.managerProfileId = managerProfileId;
    }

    const products = await this.prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        stockQuantity: true,
        isOutOfStock: true,
        managerProfileId: true,
      },
      orderBy: { stockQuantity: 'asc' },
    });

    return {
      products,
      totalCritical: products.length,
      generatedAt: new Date(),
    };
  }

  // ==========================================================================
  // ALERT CONFIG
  // ==========================================================================

  async getAlertConfig(managerProfileId: string) {
    const config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId },
    });
    return (
      config ?? {
        managerProfileId,
        enableAlerts: true,
        defaultThreshold: DEFAULT_ALERT_THRESHOLD,
        notifyEmails: [],
        alertFrequency: 'DAILY',
      }
    );
  }

  async updateAlertConfig(managerProfileId: string, dto: StockAlertConfigDto) {
    return this.prisma.stockAlertConfig.upsert({
      where: { managerProfileId },
      update: { ...dto },
      create: {
        managerProfileId,
        enableAlerts: dto.enableAlerts ?? true,
        defaultThreshold: dto.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD,
        notifyEmails: dto.notifyEmails ?? [],
        alertFrequency: dto.alertFrequency ?? 'DAILY',
      },
    });
  }

  // ==========================================================================
  // STATISTICS
  // ==========================================================================

  async getStockStats(managerProfileId: string): Promise<{
    totalProducts: number;
    outOfStock: number;
    lowStock: number;
    totalStockValue: number;
    unresolvedAlerts: number;
  }> {
    const config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    const [totalProducts, outOfStock, lowStock, products, unresolvedAlerts] =
      await Promise.all([
        this.prisma.product.count({
          where: { managerProfileId, isDeleted: false },
        }),
        this.prisma.product.count({
          where: { managerProfileId, isDeleted: false, isOutOfStock: true },
        }),
        this.prisma.product.count({
          where: {
            managerProfileId,
            isDeleted: false,
            stockQuantity: { lte: threshold, gt: 0 },
          },
        }),
        this.prisma.product.findMany({
          where: { managerProfileId, isDeleted: false },
          select: { stockQuantity: true, price: true },
        }),
        this.prisma.stockAlert.count({
          where: { isResolved: false, product: { managerProfileId } },
        }),
      ]);

    const totalStockValue = products.reduce(
      (sum, p) => sum + p.stockQuantity * p.price,
      0,
    );

    return {
      totalProducts,
      outOfStock,
      lowStock,
      totalStockValue,
      unresolvedAlerts,
    };
  }

  // ==========================================================================
  // AVAILABILITY CHECKS
  // ==========================================================================

  async checkAvailability(
    productId: string,
    quantity: number,
  ): Promise<{ available: boolean; stockQuantity: number; requested: number }> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { stockQuantity: true, isActive: true, isDeleted: true },
    });

    if (!product || product.isDeleted || !product.isActive) {
      return { available: false, stockQuantity: 0, requested: quantity };
    }

    return {
      available: product.stockQuantity >= quantity,
      stockQuantity: product.stockQuantity,
      requested: quantity,
    };
  }

  async batchCheckAvailability(
    checks: Array<{ productId: string; quantity: number }>,
  ): Promise<
    Array<{
      productId: string;
      available: boolean;
      stockQuantity: number;
      requested: number;
    }>
  > {
    const productIds = checks.map((c) => c.productId);

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isDeleted: false },
      select: { id: true, stockQuantity: true, isActive: true },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    return checks.map(({ productId, quantity }) => {
      const product = productMap.get(productId);
      if (!product || !product.isActive) {
        return {
          productId,
          available: false,
          stockQuantity: 0,
          requested: quantity,
        };
      }
      return {
        productId,
        available: product.stockQuantity >= quantity,
        stockQuantity: product.stockQuantity,
        requested: quantity,
      };
    });
  }

  // ==========================================================================
  // CRON JOBS
  //
  // [#15] Alert digest logic extracted to buildUnresolvedAlertsByManager().
  //       Previously each of the three cron methods duplicated the same
  //       "group unresolved alerts by manager" DB query + iteration logic.
  // ==========================================================================

  /** Hourly: detect low-stock and emit real-time alerts */
  @Cron(CronExpression.EVERY_HOUR)
  async checkLowStockCron(): Promise<void> {
    this.logger.log('Cron: vérification stock bas');

    const alertsByManager = await this.buildUnresolvedAlertsByManager();

    for (const [managerId, alerts] of alertsByManager.entries()) {
      for (const alert of alerts) {
        this.appEvents.emitStock({ type: 'stock:alert', alert, managerId });
      }
    }
  }

  /** Daily at 08:00: send email digest of unresolved low-stock alerts */
  @Cron('0 8 * * *')
  async sendDailyAlertDigest(): Promise<void> {
    this.logger.log('Cron: envoi digest quotidien des alertes stock');

    const alertsByManager = await this.buildUnresolvedAlertsByManager();

    for (const [managerId, alerts] of alertsByManager.entries()) {
      if (alerts.length === 0) continue;
      const managerProfile = await this.prisma.managerProfile.findUnique({
        where: { id: managerId },
        include: { user: { select: { email: true } } },
      });
      if (!managerProfile) continue;

      const emails = [managerProfile.user.email];
      const config = await this.prisma.stockAlertConfig.findUnique({
        where: { managerProfileId: managerId },
      });
      if (config?.notifyEmails?.length) emails.push(...config.notifyEmails);

      await this.mail
        .sendStockAlertDigest(emails, alerts, 'daily')
        .catch((err: unknown) => {
          this.logger.error(
            `Erreur envoi digest quotidien pour ${managerId}:`,
            err,
          );
        });
    }
  }

  /** Weekly Monday at 09:00: send weekly email digest */
  @Cron('0 9 * * 1')
  async sendWeeklyAlertDigest(): Promise<void> {
    this.logger.log('Cron: envoi digest hebdomadaire des alertes stock');

    const alertsByManager = await this.buildUnresolvedAlertsByManager();

    for (const [managerId, alerts] of alertsByManager.entries()) {
      if (alerts.length === 0) continue;
      const managerProfile = await this.prisma.managerProfile.findUnique({
        where: { id: managerId },
        include: { user: { select: { email: true } } },
      });
      if (!managerProfile) continue;

      const emails = [managerProfile.user.email];
      const config = await this.prisma.stockAlertConfig.findUnique({
        where: { managerProfileId: managerId },
      });
      if (config?.notifyEmails?.length) emails.push(...config.notifyEmails);

      await this.mail
        .sendStockAlertDigest(emails, alerts, 'weekly')
        .catch((err: unknown) => {
          this.logger.error(
            `Erreur envoi digest hebdomadaire pour ${managerId}:`,
            err,
          );
        });
    }
  }

  // ==========================================================================
  // PRIVATE HELPERS
  // ==========================================================================

  /**
   * [#15] Single source of truth for "unresolved alerts grouped by manager".
   * Replaces the triplicated logic that existed in the three cron methods.
   * Returns a Map<managerProfileId, StockAlert[]>.
   */
  private async buildUnresolvedAlertsByManager(
    managerProfileId?: string,
  ): Promise<
    Map<
      string,
      Array<{
        id: string;
        productId: string;
        productName: string;
        reference?: string | null;
        threshold: number;
        currentStock: number;
        createdAt: Date;
      }>
    >
  > {
    const where: Prisma.StockAlertWhereInput = { isResolved: false };
    if (managerProfileId) {
      where.product = { managerProfileId };
    }

    const alerts = await this.prisma.stockAlert.findMany({
      where,
      include: {
        product: {
          select: { managerProfileId: true, name: true, reference: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const map = new Map<
      string,
      Array<{
        id: string;
        productId: string;
        productName: string;
        reference?: string | null;
        threshold: number;
        currentStock: number;
        createdAt: Date;
      }>
    >();

    for (const alert of alerts) {
      const mid = alert.product.managerProfileId;
      if (!map.has(mid)) map.set(mid, []);
      map.get(mid)!.push({
        id: alert.id,
        productId: alert.productId,
        productName: alert.product.name,
        reference: alert.product.reference,
        threshold: alert.threshold,
        currentStock: alert.currentStock,
        createdAt: alert.createdAt,
      });
    }

    return map;
  }

  /**
   * Check stock level against per-manager alert config.
   * Creates a StockAlert if stock is below threshold and no open alert exists.
   */
  private async checkAndCreateAlert(
    tx: Prisma.TransactionClient,
    productId: string,
    productName: string,
    currentStock: number,
    alertConfig: AlertConfigShape,
    managerId: string,
  ): Promise<StockAlert | null> {
    if (!alertConfig?.enableAlerts) return null;

    const threshold = alertConfig.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    if (currentStock >= threshold) return null;

    const existing = await tx.stockAlert.findFirst({
      where: { productId, isResolved: false },
    });
    if (existing) return existing;

    const alert = await tx.stockAlert.create({
      data: {
        productId,
        threshold,
        currentStock,
        message: `Le stock de "${productName}" est en dessous du seuil (${currentStock} < ${threshold}).`,
      },
    });

    // Emit real-time alert (outside transaction because it's async)
    this.appEvents.emitStock({ type: 'stock:alert', alert, managerId });

    return alert;
  }

  /**
   * Resolve any open alert for a product if stock is now above threshold.
   */
  private async checkAndResolveAlert(
    tx: Prisma.TransactionClient,
    productId: string,
    currentStock: number,
  ): Promise<StockAlert | null> {
    const existing = await tx.stockAlert.findFirst({
      where: { productId, isResolved: false },
    });

    if (!existing) return null;

    // Only resolve if stock is above threshold
    const config = await tx.stockAlertConfig.findFirst({
      where: { managerProfile: { products: { some: { id: productId } } } },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    if (currentStock <= threshold) return existing; // still below threshold

    return tx.stockAlert.update({
      where: { id: existing.id },
      data: { isResolved: true, resolvedAt: new Date() },
    });
  }

  private async findProductWithConfig(
    productId: string,
  ): Promise<ProductWithAlertConfig> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        managerProfile: {
          include: { stockAlertConfig: true },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    return product;
  }

  private assertOwnership(
    product: ProductWithAlertConfig,
    managerProfileId: string,
  ): void {
    if (product.managerProfile.id !== managerProfileId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à modifier le stock de ce produit",
      );
    }
  }

  private async invalidateProductCache(productId: string): Promise<void> {
    await Promise.all([
      this.redis.del(`product:${productId}`),
      this.redis.del(`product:detail:${productId}`),
    ]);
  }
}
