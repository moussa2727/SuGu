// ============================================================================
// STOCK SERVICE - CORRIGÉ POUR LES TYPES PRISMA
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

// Type pour l'alerte avec le nom du produit (pour l'événement)
interface StockAlertEventData {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  threshold: number;
  message: string;
  createdAt: Date;
  isResolved: boolean;
}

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
  // STOCK MOVEMENTS (MANAGER ONLY - managerProfileId REQUIRED)
  // ==========================================================================

  async addStock(
    productId: string,
    movementDto: StockMovementDto,
    managerProfileId: string | undefined,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert?: StockAlert | null;
  }> {
    // MANAGER only - must have managerProfileId
    if (!managerProfileId) {
      throw new BadRequestException(
        'Seuls les managers peuvent modifier le stock',
      );
    }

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

    //  Correction: utiliser la structure correcte pour stock:movement
    this.appEvents.emitStock({
      type: 'stock:movement',
      movement: {
        productId: result.movement.productId,
        quantity: result.movement.quantity,
        type: 'in',
      },
      productId,
      triggeredBy: managerProfileId,
    });

    //  Correction: utiliser triggeredBy au lieu de managerId
    this.appEvents.emitStock({
      type: 'stock:update',
      productId,
      newStock: result.product.stockQuantity,
      oldStock: result.movement.oldStock,
      triggeredBy: managerProfileId,
    });

    this.logger.log(
      `Stock ajouté: +${quantity} pour produit ${productId} (manager: ${managerProfileId})`,
    );

    return result;
  }

  async removeStock(
    productId: string,
    movementDto: StockMovementDto,
    managerProfileId: string | undefined,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert?: StockAlert | null;
  }> {
    // MANAGER only - must have managerProfileId
    if (!managerProfileId) {
      throw new BadRequestException(
        'Seuls les managers peuvent modifier le stock',
      );
    }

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

    //  Correction: utiliser la structure correcte pour stock:movement
    this.appEvents.emitStock({
      type: 'stock:movement',
      movement: {
        productId: result.movement.productId,
        quantity: result.movement.quantity,
        type: 'out',
      },
      productId,
      triggeredBy: managerProfileId,
    });

    //  Correction: utiliser triggeredBy au lieu de managerId
    this.appEvents.emitStock({
      type: 'stock:update',
      productId,
      newStock: result.product.stockQuantity,
      oldStock: result.movement.oldStock,
      triggeredBy: managerProfileId,
    });

    if (result.product.isOutOfStock) {
      //  Correction: utiliser triggeredBy au lieu de managerId
      this.appEvents.emitStock({
        type: 'stock:outage',
        productId,
        triggeredBy: managerProfileId,
      });
    }

    this.logger.log(
      `Stock retiré: -${quantity} pour produit ${productId} (manager: ${managerProfileId})`,
    );

    return result;
  }

  // ==========================================================================
  // AJUSTEMENT STOCK
  // ==========================================================================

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

    // Vérification d'ownership seulement si managerProfileId est fourni
    if (managerProfileId && product.managerProfile.id !== managerProfileId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à modifier le stock de ce produit",
      );
    }

    //  AJOUT IDEMPOTENCE : vérifier si la quantité est déjà la même
    if (product.stockQuantity === newQuantity) {
      this.logger.debug(
        `Product ${productId} already has stock ${newQuantity}, returning existing without changes`,
      );

      // Retourner le produit existant sans créer de mouvement
      return {
        product: product as unknown as Product,
        movement: {} as StockMovement,
        alert: null,
      };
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
        data: {
          stockQuantity: newQuantity,
          isOutOfStock: newQuantity === 0,
        },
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

      let alert: StockAlert | null;
      if (newQuantity < oldStock) {
        // Stock diminué → vérifier si alerte nécessaire
        alert = await this.checkAndCreateAlert(
          tx,
          productId,
          product.name,
          newQuantity,
          product.managerProfile.stockAlertConfig,
          managerProfileId ?? 'SYSTEM',
        );
      } else {
        // Stock augmenté → résoudre les alertes existantes
        alert = await this.checkAndResolveAlert(tx, productId, newQuantity);
      }

      return { product: updatedProduct, movement, alert };
    });

    await this.invalidateProductCache(productId);

    // Émettre événement WebSocket seulement s'il y a eu un vrai changement
    if (delta !== 0) {
      // Émettre l'événement de mise à jour
      this.appEvents.emitStock({
        type: 'stock:update',
        productId,
        newStock: result.product.stockQuantity,
        oldStock,
        triggeredBy: managerProfileId ?? 'SYSTEM',
      });

      // Émettre événement de mouvement
      this.appEvents.emitStock({
        type: 'stock:movement',
        movement: {
          productId: result.movement.productId,
          quantity: result.movement.quantity,
          type: delta > 0 ? 'in' : 'out',
        },
        productId,
        triggeredBy: managerProfileId ?? 'SYSTEM',
      });

      // Émettre alerte de rupture si nécessaire
      if (result.product.isOutOfStock && newQuantity === 0) {
        this.appEvents.emitStock({
          type: 'stock:outage',
          productId,
          triggeredBy: managerProfileId ?? 'SYSTEM',
        });
      }
    }

    this.logger.log(
      `Ajustement stock: ${oldStock} → ${newQuantity} pour produit ${productId} (delta: ${delta > 0 ? '+' : ''}${delta})`,
    );

    return result;
  }

  // ==========================================================================
  // RETURN STOCK (system-initiated, no ownership check)
  // ==========================================================================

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

  // ==========================================================================
  // MOVEMENT HISTORY (MANAGER voit ses produits, ADMIN voit tout)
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
  // ALERTS STOCK
  // ==========================================================================

  async getStockAlerts(
    managerProfileId: string | undefined,
    query: StockAlertQueryDto,
  ): Promise<{
    data: StockAlert[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const { isResolved, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.StockAlertWhereInput = {};
    if (managerProfileId) {
      where.product = { managerProfileId };
    }
    if (isResolved !== undefined) {
      where.isResolved = isResolved;
    }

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
    managerProfileId: string | undefined,
  ): Promise<StockAlert> {
    const alert = await this.prisma.stockAlert.findUnique({
      where: { id: alertId },
      include: { product: { select: { managerProfileId: true } } },
    });

    if (!alert) {
      throw new NotFoundException('Alerte non trouvée');
    }

    // Si managerProfileId est fourni, vérifier l'ownership
    if (
      managerProfileId &&
      alert.product.managerProfileId !== managerProfileId
    ) {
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
    managerProfileId: string | undefined,
  ): Promise<{ resolved: number }> {
    // Si managerProfileId est fourni, ne résoudre que ses alertes
    // Sinon, ADMIN voit tout (mais ne peut pas les résoudre en batch)
    if (!managerProfileId) {
      // ADMIN - retourner 0 car ADMIN ne devrait pas résoudre les alertes en batch
      return { resolved: 0 };
    }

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
  // ==========================================================================

  async getRestockingSuggestions(managerProfileId?: string): Promise<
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
    // MANAGER only - must have managerProfileId
    if (!managerProfileId) {
      return [];
    }

    const config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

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
    managerProfileId?: string,
    options: { category?: 'A' | 'B' | 'C'; limit?: number } = {},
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

    // MANAGER only
    if (!managerProfileId) {
      return { products: [], generatedAt: new Date() };
    }

    const config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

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

  async getAlertConfig(managerProfileId?: string) {
    if (!managerProfileId) {
      // ADMIN - retourner config par défaut
      return {
        enableAlerts: true,
        defaultThreshold: DEFAULT_ALERT_THRESHOLD,
        notifyEmails: [],
        alertFrequency: 'DAILY',
      };
    }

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

  async updateAlertConfig(
    managerProfileId: string | undefined,
    dto: StockAlertConfigDto,
  ) {
    // MANAGER only
    if (!managerProfileId) {
      throw new BadRequestException(
        'Seuls les managers peuvent modifier la configuration',
      );
    }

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

  async getStockStats(managerProfileId?: string): Promise<{
    totalProducts: number;
    outOfStock: number;
    lowStock: number;
    totalStockValue: number;
    unresolvedAlerts: number;
  }> {
    const config = managerProfileId
      ? await this.prisma.stockAlertConfig.findUnique({
          where: { managerProfileId },
        })
      : null;
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    const productWhere: Prisma.ProductWhereInput = managerProfileId
      ? { managerProfileId, isDeleted: false }
      : { isDeleted: false };

    const alertWhere: Prisma.StockAlertWhereInput = managerProfileId
      ? { isResolved: false, product: { managerProfileId } }
      : { isResolved: false };

    const [totalProducts, outOfStock, lowStock, products, unresolvedAlerts] =
      await Promise.all([
        this.prisma.product.count({ where: productWhere }),
        this.prisma.product.count({
          where: { ...productWhere, isOutOfStock: true },
        }),
        this.prisma.product.count({
          where: {
            ...productWhere,
            stockQuantity: { lte: threshold, gt: 0 },
          },
        }),
        this.prisma.product.findMany({
          where: productWhere,
          select: { stockQuantity: true, price: true },
        }),
        this.prisma.stockAlert.count({ where: alertWhere }),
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
  // AVAILABILITY CHECKS (public)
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
  // ==========================================================================

  @Cron(CronExpression.EVERY_HOUR)
  async checkLowStockCron(): Promise<void> {
    this.logger.log('Cron: vérification stock bas');

    const alertsByManager = await this.buildUnresolvedAlertsByManager();

    for (const [managerId, alerts] of alertsByManager.entries()) {
      for (const alert of alerts) {
        //  Utiliser le type StockAlertEventData
        const alertEventData: StockAlertEventData = {
          id: alert.id,
          productId: alert.productId,
          productName: alert.productName,
          currentStock: alert.currentStock,
          threshold: alert.threshold,
          message: alert.message,
          createdAt: alert.createdAt,
          isResolved: false,
        };

        this.appEvents.emitStock({
          type: 'stock:alert',
          alert: alertEventData,
          triggeredBy: managerId,
        });
      }
    }
  }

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
        message: string;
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
        message: string;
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
        message: alert.message,
        createdAt: alert.createdAt,
      });
    }

    return map;
  }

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

    //  Créer l'alerte
    const alert = await tx.stockAlert.create({
      data: {
        productId,
        threshold,
        currentStock,
        message: `Le stock de "${productName}" est en dessous du seuil (${currentStock} < ${threshold}).`,
      },
    });

    //  Pour l'événement, utiliser StockAlertEventData
    const alertEventData: StockAlertEventData = {
      id: alert.id,
      productId: alert.productId,
      productName: productName,
      currentStock: alert.currentStock,
      threshold: alert.threshold,
      message: alert.message,
      createdAt: alert.createdAt,
      isResolved: alert.isResolved,
    };

    this.appEvents.emitStock({
      type: 'stock:alert',
      alert: alertEventData,
      triggeredBy: managerId,
    });

    return alert;
  }

  private async checkAndResolveAlert(
    tx: Prisma.TransactionClient,
    productId: string,
    currentStock: number,
  ): Promise<StockAlert | null> {
    const existing = await tx.stockAlert.findFirst({
      where: { productId, isResolved: false },
    });

    if (!existing) return null;

    const config = await tx.stockAlertConfig.findFirst({
      where: { managerProfile: { products: { some: { id: productId } } } },
    });
    const threshold = config?.defaultThreshold ?? DEFAULT_ALERT_THRESHOLD;

    if (currentStock <= threshold) return existing;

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
