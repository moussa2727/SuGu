import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import {
  Prisma,
  StockMovementType,
  StockAlert,
  Product,
  StockMovement,
  StockAlertConfig,
} from '@prisma/client';
import { RedisService } from '@/cache/redis.service';
import { MailService } from '@/mail/mail.service';
import { StockMovementDto } from '@/stock/dto/stock-movement.dto';
import { AppEventsService } from '@/common/events/app-events.service';


@Injectable()
export class StockService {
  private readonly logger = new Logger(StockService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly mail: MailService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==================== MOUVEMENTS DE STOCK ====================

  /**
   * Effectuer un mouvement d'entrée de stock (ADD/RESTOCK/RETURN)
   * Vérifie quantity > 0
   */
  async addStock(
    productId: string,
    movementDto: StockMovementDto,
    managerId: string,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert?: StockAlert | null;
  }> {
    const { quantity, reason, reference } = movementDto;

    // Règle métier: Mouvement entrée - vérifier quantity > 0
    if (quantity <= 0) {
      throw new BadRequestException(
        "La quantité doit être supérieure à 0 pour un mouvement d'entrée",
      );
    }

    // Vérifier que le produit existe
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        managerProfile: {
          include: {
            stockAlertConfig: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (product.managerProfileId !== managerId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à modifier le stock de ce produit",
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const oldStock = product.stockQuantity;
      const newStock = oldStock + quantity;

      // Le stock ne peut jamais être négatif
      if (newStock < 0) {
        throw new BadRequestException(
          'Le stock ne peut pas être négatif. Stock actuel: ' +
            oldStock +
            ', tentative: ' +
            newStock,
        );
      }

      // Mettre à jour le stock du produit
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          stockQuantity: newStock,
          isOutOfStock: false,
        },
      });

      // Créer le mouvement de stock
      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantity,
          oldStock,
          newStock,
          type: StockMovementType.IMPORT,
          reason: reason || 'Ajout manuel',
          reference,
          createdBy: managerId,
        },
      });

      // Vérifier si une alerte doit être résolue
      const alert = await this.checkAndResolveAlert(tx, productId, newStock);

      return { product: updatedProduct, movement, alert };
    });

    // Invalider le cache
    await this.invalidateProductCache(productId);

    this.logger.log(
      `Stock ajouté: +${quantity} pour produit ${productId} (manager: ${managerId})`,
    );

    return result;
  }

  /**
   * Effectuer un mouvement de sortie de stock (REMOVE/ORDER/ADJUST)
   * Vérifie stock >= quantity
   */
  async removeStock(
    productId: string,
    movementDto: StockMovementDto,
    managerId: string,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert?: StockAlert | null;
  }> {
    const { quantity, reason, reference } = movementDto;

    // Règle métier: Mouvement sortie - vérifier stock >= quantity
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        managerProfile: {
          include: {
            stockAlertConfig: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (product.managerProfileId !== managerId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à modifier le stock de ce produit",
      );
    }

    if (product.stockQuantity < quantity) {
      throw new BadRequestException(
        `Stock insuffisant. Disponible: ${product.stockQuantity}, Demandé: ${quantity}`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const oldStock = product.stockQuantity;
      const newStock = oldStock - quantity;

      // Mettre à jour le stock du produit
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          stockQuantity: newStock,
          isOutOfStock: newStock === 0,
        },
      });

      // Créer le mouvement de stock
      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantity,
          oldStock,
          newStock,
          type: StockMovementType.ADJUSTMENT,
          reason: reason || 'Retrait manuel',
          reference,
          createdBy: managerId,
        },
      });

      // Vérifier si une alerte doit être créée
      const alert = await this.checkAndCreateAlert(
        tx,
        productId,
        newStock,
        product.managerProfile.stockAlertConfig,
        managerId,
      );

      return { product: updatedProduct, movement, alert };
    });

    // Invalider le cache
    await this.invalidateProductCache(productId);

    this.logger.log(
      `Stock retiré: -${quantity} pour produit ${productId} (manager: ${managerId})`,
    );

    return result;
  }

  /**
   * Effectuer un retour de stock (RETURN)
   * Utilisé pour les retours clients ou annulations
   */
  async returnStock(
    productId: string,
    quantity: number,
    reason?: string,
    reference?: string,
    createdBy?: string,
  ): Promise<{
    product: any;
    movement: any;
  }> {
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

      // Mettre à jour le stock
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          stockQuantity: newStock,
          isOutOfStock: false,
        },
      });

      // Créer le mouvement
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

      // Résoudre les alertes si nécessaire
      await this.checkAndResolveAlert(tx, productId, newStock);

      return { product: updatedProduct, movement };
    });

    await this.invalidateProductCache(productId);

    this.logger.log(`Retour stock: +${quantity} pour produit ${productId}`);

    return result;
  }

  /**
   * Ajuster le stock (ADJUST)
   * Pour les corrections d'inventaire
   */
  async adjustStock(
    productId: string,
    newQuantity: number,
    reason?: string,
    managerId?: string,
  ): Promise<{
    product: Product;
    movement: StockMovement;
    alert: StockAlert | null;
  }> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        managerProfile: {
          include: {
            stockAlertConfig: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (managerId && product.managerProfileId !== managerId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à modifier le stock de ce produit",
      );
    }

    // Le stock ne peut jamais être négatif
    if (newQuantity < 0) {
      throw new BadRequestException(
        'Le stock ne peut pas être négatif. Stock actuel: ' +
          product.stockQuantity +
          ', tentative: ' +
          newQuantity,
      );
    }

    const oldStock = product.stockQuantity;
    const quantity = newQuantity - oldStock;

    const result: {
      product: Product;
      movement: StockMovement;
      alert: StockAlert | null;
    } = await this.prisma.$transaction(async (tx) => {
      // Mettre à jour le stock
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          stockQuantity: newQuantity,
          isOutOfStock: newQuantity === 0,
        },
      });

      // Créer le mouvement
      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantity: Math.abs(quantity),
          oldStock,
          newStock: newQuantity,
          type: StockMovementType.ADJUSTMENT,
          reason: reason || 'Ajustement inventaire',
          createdBy: managerId || 'SYSTEM',
        },
      });

      // Vérifier les alertes
      let alert: StockAlert | null;
      if (
        newQuantity <=
        (product.managerProfile.stockAlertConfig?.defaultThreshold || 5)
      ) {
        alert = await this.checkAndCreateAlert(
          tx,
          productId,
          newQuantity,
          product.managerProfile.stockAlertConfig,
          managerId!,
        );
      } else {
        alert = await this.checkAndResolveAlert(tx, productId, newQuantity);
      }

      return { product: updatedProduct, movement, alert };
    });

    await this.invalidateProductCache(productId);

    this.logger.log(
      `Ajustement stock: ${oldStock} -> ${newQuantity} pour produit ${productId}`,
    );

    return result;
  }

  // ==================== HISTORIQUE DES MOUVEMENTS ====================

  /**
   * Obtenir l'historique des mouvements avec filtres
   */
  async getMovementHistory(params: {
    productId?: string;
    managerId?: string;
    type?: StockMovementType;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{
    data: any[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const {
      productId,
      managerId,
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

    // Si managerId, filtrer par ses produits
    if (managerId) {
      where.product = {
        managerProfileId: managerId,
      };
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
              managerProfile: {
                select: {
                  id: true,
                  companyName: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.stockMovement.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ==================== ALERTES STOCK ====================

  /**
   * Vérifier et créer une alerte de stock bas
   */
  private async checkAndCreateAlert(
    tx: Prisma.TransactionClient,
    productId: string,
    currentStock: number,
    alertConfig: {
      enableAlerts?: boolean;
      defaultThreshold?: number;
      notifyEmails?: string[];
    } | null,
    managerId: string,
  ): Promise<StockAlert | null> {
    if (!alertConfig || !alertConfig.enableAlerts) {
      return null;
    }

    const threshold = alertConfig.defaultThreshold || 5;

    if (currentStock <= threshold) {
      // ANTI-SPAM: Vérifier si une alerte a été envoyée dans les dernières 6h
      const sixHoursAgo = new Date();
      sixHoursAgo.setHours(sixHoursAgo.getHours() - 6);

      const recentAlert = await tx.stockAlert.findFirst({
        where: {
          productId,
          createdAt: {
            gt: sixHoursAgo,
          },
        },
      });

      if (recentAlert) {
        this.logger.log(
          `Alerte anti-spam: alerte déjà envoyée pour ${productId} dans les 6 dernières heures`,
        );
        return null;
      }

      // Vérifier si une alerte non résolue existe déjà
      const existingAlert = await tx.stockAlert.findFirst({
        where: {
          productId,
          isResolved: false,
        },
      });

      if (!existingAlert) {
        // Créer une nouvelle alerte
        const alert = await tx.stockAlert.create({
          data: {
            productId,
            threshold,
            currentStock,
            message: `Stock bas pour le produit. Seuil: ${threshold}, Actuel: ${currentStock}`,
          },
        });

        // Queue async pour envoi email (anti-blocage)
        this.queueStockAlertEmail(alert.id, alertConfig);

        // Émettre l'alerte en temps réel via WebSocket
        this.appEvents.emitStock({
          type: 'stock:alert',
          alert,
          managerId,
        });

        return alert;
      }
    }

    return null;
  }

  /**
   * Mettre en queue l'envoi d'email d'alerte (async, ne bloque pas)
   */
  private queueStockAlertEmail(
    alertId: string,
    config: { notifyEmails?: string[] } | null,
  ): void {
    setImmediate(() => {
      this.processStockAlertEmail(alertId, config).catch((error: Error) => {
        this.logger.error(`Erreur envoi email alerte ${alertId}:`, error);
      });
    });
  }

  private async processStockAlertEmail(
    alertId: string,
    config: { notifyEmails?: string[] } | null,
  ): Promise<void> {
    // Récupérer les données de l'alerte avec le produit
    const alert = await this.prisma.stockAlert.findUnique({
      where: { id: alertId },
      include: {
        product: {
          include: {
            managerProfile: {
              select: {
                companyName: true,
                user: { select: { email: true } },
              },
            },
          },
        },
      },
    });

    if (!alert) {
      this.logger.warn(`Alerte ${alertId} non trouvée`);
      return;
    }

    // Déterminer les destinataires
    const notifyEmails = config?.notifyEmails || [];
    const managerEmail = alert.product.managerProfile?.user?.email;
    const emails: string[] =
      notifyEmails.length > 0
        ? notifyEmails
        : managerEmail
          ? [managerEmail]
          : [];

    if (emails.length === 0) {
      this.logger.warn(`Aucun email destinataire pour l'alerte ${alertId}`);
      return;
    }

    // Envoyer l'email avec le template
    await this.mail.sendStockAlertEmail(emails, {
      productName: alert.product.name,
      productReference: alert.product.reference || 'N/A',
      currentStock: alert.currentStock,
      threshold: alert.threshold,
      managerName: alert.product.managerProfile?.companyName,
    });

    this.logger.log(
      `Email alerte stock ${alertId} envoyé à ${emails.join(', ')}`,
    );
  }

  /**
   * Vérifier et résoudre une alerte de stock
   */
  private async checkAndResolveAlert(
    tx: Prisma.TransactionClient,
    productId: string,
    currentStock: number,
  ): Promise<StockAlert | null> {
    const unresolvedAlert = await tx.stockAlert.findFirst({
      where: {
        productId,
        isResolved: false,
      },
    });

    if (unresolvedAlert && currentStock > unresolvedAlert.threshold) {
      // Résoudre l'alerte
      const resolvedAlert = await tx.stockAlert.update({
        where: { id: unresolvedAlert.id },
        data: {
          isResolved: true,
          resolvedAt: new Date(),
          resolvedBy: 'SYSTEM',
        },
      });

      return resolvedAlert;
    }

    return null;
  }

  /**
   * Obtenir les alertes de stock pour un manager
   */
  async getStockAlerts(
    managerId: string,
    params: {
      isResolved?: boolean;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<{
    data: any[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const { isResolved, page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.StockAlertWhereInput = {
      product: {
        managerProfileId: managerId,
      },
    };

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
              photoUrl: true,
            },
          },
        },
      }),
      this.prisma.stockAlert.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Résoudre manuellement une alerte de stock
   */
  async resolveAlert(alertId: string, managerId: string): Promise<StockAlert> {
    const alert = await this.prisma.stockAlert.findUnique({
      where: { id: alertId },
      include: {
        product: {
          select: {
            managerProfileId: true,
          },
        },
      },
    });

    if (!alert) {
      throw new NotFoundException('Alerte non trouvée');
    }

    if (alert.product.managerProfileId !== managerId) {
      throw new BadRequestException(
        "Vous n'êtes pas autorisé à résoudre cette alerte",
      );
    }

    if (alert.isResolved) {
      throw new BadRequestException('Cette alerte est déjà résolue');
    }

    const resolved = await this.prisma.stockAlert.update({
      where: { id: alertId },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: managerId,
      },
    });

    this.logger.log(`Alerte ${alertId} résolue par manager ${managerId}`);

    return resolved;
  }

  // ==================== CONFIGURATION ALERTES ====================

  /**
   * Obtenir ou créer la configuration d'alertes d'un manager
   */
  async getAlertConfig(managerId: string): Promise<StockAlertConfig> {
    let config = await this.prisma.stockAlertConfig.findUnique({
      where: { managerProfileId: managerId },
    });

    if (!config) {
      config = await this.prisma.stockAlertConfig.create({
        data: {
          managerProfileId: managerId,
          defaultThreshold: 5,
          enableAlerts: true,
          alertFrequency: 'DAILY',
          notifyEmails: [],
        },
      });
    }

    return config;
  }

  /**
   * Mettre à jour la configuration d'alertes
   */
  async updateAlertConfig(
    managerId: string,
    updateData: {
      defaultThreshold?: number;
      enableAlerts?: boolean;
      alertFrequency?: 'IMMEDIATE' | 'HOURLY' | 'DAILY' | 'WEEKLY';
      notifyEmails?: string[];
    },
  ): Promise<StockAlertConfig> {
    const config = await this.getAlertConfig(managerId);

    const updated = await this.prisma.stockAlertConfig.update({
      where: { id: config.id },
      data: updateData,
    });

    this.logger.log(
      `Configuration alertes mise à jour pour manager ${managerId}`,
    );

    return updated;
  }

  // ==================== CRON: VÉRIFICATION AUTOMATIQUE ====================

  /**
   * Cron quotidien: Vérifier les stocks bas et envoyer les alertes groupées
   */
  async checkLowStockAndSendAlerts(): Promise<void> {
    const configs = await this.prisma.stockAlertConfig.findMany({
      where: {
        enableAlerts: true,
        managerProfile: {
          products: {
            some: {
              stockQuantity: {
                lte: 5, // Seuil par défaut
              },
            },
          },
        },
      },
      include: {
        managerProfile: {
          include: {
            user: { select: { email: true } },
            products: {
              where: {
                stockQuantity: {
                  lte: 5,
                },
              },
              select: {
                id: true,
                name: true,
                reference: true,
                stockQuantity: true,
              },
            },
          },
        },
      },
    });

    for (const config of configs) {
      const products = config.managerProfile?.products;
      if (products && products.length > 0) {
        const managerEmail = config.managerProfile?.user?.email;
        const emails: string[] =
          config.notifyEmails?.length > 0
            ? config.notifyEmails
            : managerEmail
              ? [managerEmail]
              : [];

        if (emails.length > 0) {
          const html = this.mail.renderStockAlertSummaryHtml({
            managerName: config.managerProfile?.companyName,
            companyName: config.managerProfile?.companyName,
            products: products.map((p: { name: string; stockQuantity: number; reference?: string | null }) => ({
              name: p.name,
              stockQuantity: p.stockQuantity,
              reference: p.reference,
            })),
          });

          await this.mail.sendEmail({
            to: emails.join(','),
            subject: `Alerte stock journalière - ${config.managerProfile?.companyName}`,
            html,
          });
        }

        // Mettre à jour lastAlertSent
        await this.prisma.stockAlertConfig.update({
          where: { id: config.id },
          data: { lastAlertSent: new Date() },
        });
      }
    }

    this.logger.log(`Vérification automatique des stocks bas terminée`);
  }

  // ==================== RÉAPPROVISIONNEMENT SUGGESTION ====================

  /**
   * Analyser l'historique des ventes et suggérer des quantités de réapprovisionnement
   * Basé sur: moyenne des ventes sur 30 jours + stock actuel + seuil de sécurité
   */
  async getRestockingSuggestions(managerId: string): Promise<
    {
      productId: string;
      productName: string;
      currentStock: number;
      avgDailySales: number;
      daysUntilStockout: number;
      suggestedQuantity: number;
      reason: string;
    }[]
  > {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Récupérer les produits du manager avec leurs stocks
    const products = await this.prisma.product.findMany({
      where: {
        managerProfileId: managerId,
        isActive: true,
        isDeleted: false,
      },
      select: {
        id: true,
        name: true,
        stockQuantity: true,
        reference: true,
      },
    });

    const suggestions: Array<{
      productId: string;
      productName: string;
      currentStock: number;
      avgDailySales: number;
      daysUntilStockout: number;
      suggestedQuantity: number;
      reason: string;
    }> = [];

    for (const product of products) {
      // Calculer les ventes moyennes sur 30 jours
      const orderItems = await this.prisma.orderItem.findMany({
        where: {
          productId: product.id,
          order: {
            createdAt: {
              gte: thirtyDaysAgo,
            },
            orderStatus: {
              not: 'CANCELLED',
            },
          },
        },
        select: {
          quantity: true,
        },
      });

      const totalSales = orderItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );
      const avgDailySales = totalSales / 30;
      const daysUntilStockout =
        avgDailySales > 0
          ? Math.floor(product.stockQuantity / avgDailySales)
          : 999;

      // Suggérer si stock faible ou rupture imminente (< 7 jours)
      if (daysUntilStockout < 7 || product.stockQuantity <= 5) {
        const safetyStock = Math.ceil(avgDailySales * 7); // Stock de sécurité: 7 jours
        const suggestedQuantity = Math.max(
          safetyStock - product.stockQuantity,
          avgDailySales * 30 - product.stockQuantity, // 30 jours de ventes
          10, // Minimum 10 unités
        );

        suggestions.push({
          productId: product.id,
          productName: product.name,
          currentStock: product.stockQuantity,
          avgDailySales: parseFloat(avgDailySales.toFixed(2)),
          daysUntilStockout,
          suggestedQuantity: Math.ceil(suggestedQuantity),
          reason:
            daysUntilStockout < 7
              ? `Rupture imminente dans ${daysUntilStockout} jours`
              : 'Stock sous le seuil critique',
        });
      }
    }

    // Trier par urgence (daysUntilStockout croissant)
    return suggestions.sort(
      (a, b) => a.daysUntilStockout - b.daysUntilStockout,
    );
  }

  // ==================== INVENTAIRE TOURNANT ====================

  /**
   * Générer une liste de produits à compter pour inventaire tournant
   * Stratégie ABC:
   * - A: Produits à forte rotation (comptage fréquent)
   * - B: Produits moyenne rotation
   * - C: Produits faible rotation (comptage rare)
   */
  async getRollingInventoryList(
    managerId: string,
    params: {
      category?: 'A' | 'B' | 'C';
      limit?: number;
    } = {},
  ): Promise<{
    category: string;
    products: {
      id: string;
      name: string;
      reference: string | null;
      currentStock: number;
      lastMovementAt: Date | null;
      movementCount: number;
      priority: 'HIGH' | 'MEDIUM' | 'LOW';
    }[];
  }> {
    const { category = 'A', limit = 20 } = params;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Récupérer tous les produits avec leurs mouvements récents
    const products = await this.prisma.product.findMany({
      where: {
        managerProfileId: managerId,
        isActive: true,
        isDeleted: false,
      },
      select: {
        id: true,
        name: true,
        reference: true,
        stockQuantity: true,
        stockMovements: {
          where: {
            createdAt: {
              gte: thirtyDaysAgo,
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
          select: {
            createdAt: true,
          },
        },
        _count: {
          select: {
            stockMovements: {
              where: {
                createdAt: {
                  gte: thirtyDaysAgo,
                },
              },
            },
          },
        },
      },
    });

    // Classifier les produits par catégorie ABC
    const classifiedProducts = products.map((product) => {
      const movementCount = product._count.stockMovements;
      let priority: 'HIGH' | 'MEDIUM' | 'LOW';

      // Classification ABC basée sur le nombre de mouvements
      if (movementCount >= 20) {
        priority = 'HIGH'; // Catégorie A
      } else if (movementCount >= 5) {
        priority = 'MEDIUM'; // Catégorie B
      } else {
        priority = 'LOW'; // Catégorie C
      }

      return {
        id: product.id,
        name: product.name,
        reference: product.reference,
        currentStock: product.stockQuantity,
        lastMovementAt: product.stockMovements[0]?.createdAt || null,
        movementCount,
        priority,
      };
    });

    // Filtrer par catégorie demandée
    const filteredProducts = classifiedProducts.filter((p) => {
      if (category === 'A') return p.priority === 'HIGH';
      if (category === 'B') return p.priority === 'MEDIUM';
      if (category === 'C') return p.priority === 'LOW';
      return true;
    });

    // Trier par priorité et nombre de mouvements
    const sortedProducts = filteredProducts
      .sort((a, b) => b.movementCount - a.movementCount)
      .slice(0, limit);

    return {
      category,
      products: sortedProducts,
    };
  }

  // ==================== BATCH: RÉSOLUTION ALERTES ====================

  /**
   * Résoudre automatiquement toutes les alertes dont le stock est remonté
   * Batch update pour performance
   */
  async batchResolveAlerts(managerId: string): Promise<{
    resolvedCount: number;
    alerts: string[];
  }> {
    // Trouver les alertes non résolues pour ce manager
    const unresolvedAlerts = await this.prisma.stockAlert.findMany({
      where: {
        isResolved: false,
        product: {
          managerProfileId: managerId,
        },
      },
      include: {
        product: {
          select: {
            id: true,
            stockQuantity: true,
          },
        },
      },
    });

    const alertsToResolve = unresolvedAlerts.filter(
      (alert) => alert.product.stockQuantity > alert.threshold,
    );

    if (alertsToResolve.length === 0) {
      return { resolvedCount: 0, alerts: [] };
    }

    // Batch update
    const alertIds = alertsToResolve.map((a) => a.id);

    await this.prisma.stockAlert.updateMany({
      where: {
        id: {
          in: alertIds,
        },
      },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: 'SYSTEM_AUTO',
      },
    });

    this.logger.log(
      `${alertsToResolve.length} alertes résolues automatiquement pour manager ${managerId}`,
    );

    return {
      resolvedCount: alertsToResolve.length,
      alerts: alertIds,
    };
  }

  // ==================== MATERIALIZED VIEW: STOCK CRITIQUE ====================

  /**
   * Obtenir la vue matérialisée des produits en stock critique
   * Mise en cache Redis pour performance
   */
  async getCriticalStockView(managerId?: string): Promise<{
    products: {
      id: string;
      name: string;
      reference: string | null;
      stockQuantity: number;
      threshold: number;
      alertStatus: 'CRITICAL' | 'LOW' | 'OK';
      managerId: string;
      managerName: string | undefined;
    }[];
    lastUpdated: Date;
  }> {
    const cacheKey = `critical-stock:${managerId || 'all'}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return cached as {
        products: {
          id: string;
          name: string;
          reference: string | null;
          stockQuantity: number;
          threshold: number;
          alertStatus: 'CRITICAL' | 'LOW' | 'OK';
          managerId: string;
          managerName: string | undefined;
        }[];
        lastUpdated: Date;
      };
    }

    // Construire la requête
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      isDeleted: false,
    };

    if (managerId) {
      where.managerProfileId = managerId;
    }

    const products = await this.prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        reference: true,
        stockQuantity: true,
        managerProfileId: true,
        managerProfile: {
          select: {
            companyName: true,
            stockAlertConfig: {
              select: {
                defaultThreshold: true,
              },
            },
          },
        },
      },
    });

    const criticalProducts = products
      .map((product) => {
        const threshold =
          product.managerProfile?.stockAlertConfig?.defaultThreshold || 5;
        let alertStatus: 'CRITICAL' | 'LOW' | 'OK';

        if (product.stockQuantity === 0) {
          alertStatus = 'CRITICAL';
        } else if (product.stockQuantity <= threshold) {
          alertStatus = 'LOW';
        } else {
          alertStatus = 'OK';
        }

        return {
          id: product.id,
          name: product.name,
          reference: product.reference,
          stockQuantity: product.stockQuantity,
          threshold,
          alertStatus,
          managerId: product.managerProfileId,
          managerName: product.managerProfile?.companyName,
        };
      })
      .filter((p) => p.alertStatus !== 'OK') // Ne garder que les produits critiques
      .sort((a, b) => a.stockQuantity - b.stockQuantity);

    const result = {
      products: criticalProducts,
      lastUpdated: new Date(),
    };

    // Cacher pendant 5 minutes
    await this.redis.set(cacheKey, JSON.stringify(result), 300);

    return result;
  }

  // ==================== CRON: ENVOI ALERTES GROUPÉES PAR FRÉQUENCE ====================

  /**
   * Cron: Envoyer les alertes groupées selon la fréquence configurée
   * - IMMEDIATE: Envoi immédiat (déjà géré par les mouvements)
   * - HOURLY: Vérification horaire
   * - DAILY: Déjà géré par checkLowStockAndSendAlerts
   * - WEEKLY: Envoi hebdomadaire
   */
  async sendHourlyAlerts(): Promise<void> {
    const configs = await this.prisma.stockAlertConfig.findMany({
      where: {
        enableAlerts: true,
        alertFrequency: 'HOURLY',
      },
      include: {
        managerProfile: {
          include: {
            user: { select: { email: true } },
            products: {
              where: {
                stockQuantity: {
                  lte: 5,
                },
              },
              select: {
                id: true,
                name: true,
                reference: true,
                stockQuantity: true,
              },
            },
          },
        },
      },
    });

    for (const config of configs) {
      const products = config.managerProfile?.products;
      if (products && products.length > 0) {
        const managerEmail = config.managerProfile?.user?.email;
        const emails: string[] =
          config.notifyEmails?.length > 0
            ? config.notifyEmails
            : managerEmail
              ? [managerEmail]
              : [];

        if (emails.length > 0) {
          const html = this.mail.renderStockAlertSummaryHtml({
            managerName: config.managerProfile?.companyName,
            companyName: config.managerProfile?.companyName,
            products: products.map((p: { name: string; stockQuantity: number; reference?: string | null }) => ({
              name: p.name,
              stockQuantity: p.stockQuantity,
              reference: p.reference,
            })),
          });

          await this.mail.sendEmail({
            to: emails.join(','),
            subject: `Alerte stock horaire - ${config.managerProfile?.companyName}`,
            html,
          });
        }
      }
    }

    this.logger.log('Alertes horaires envoyées');
  }

  async sendWeeklyAlerts(): Promise<void> {
    const configs = await this.prisma.stockAlertConfig.findMany({
      where: {
        enableAlerts: true,
        alertFrequency: 'WEEKLY',
      },
      include: {
        managerProfile: {
          include: {
            user: { select: { email: true } },
            products: {
              where: {
                stockQuantity: {
                  lte: 5,
                },
              },
              select: {
                id: true,
                name: true,
                reference: true,
                stockQuantity: true,
              },
            },
          },
        },
      },
    });

    for (const config of configs) {
      const products = config.managerProfile?.products;
      if (products && products.length > 0) {
        const managerEmail = config.managerProfile?.user?.email;
        const emails: string[] =
          config.notifyEmails?.length > 0
            ? config.notifyEmails
            : managerEmail
              ? [managerEmail]
              : [];

        if (emails.length > 0) {
          const html = this.mail.renderStockAlertSummaryHtml({
            managerName: config.managerProfile?.companyName,
            companyName: config.managerProfile?.companyName,
            products: products.map((p: { name: string; stockQuantity: number; reference?: string | null }) => ({
              name: p.name,
              stockQuantity: p.stockQuantity,
              reference: p.reference,
            })),
          });

          await this.mail.sendEmail({
            to: emails.join(','),
            subject: `Alerte stock hebdomadaire - ${config.managerProfile?.companyName}`,
            html,
          });
        }
      }
    }

    this.logger.log('Alertes hebdomadaires envoyées');
  }

  // ==================== DISPONIBILITÉ ====================

  /**
   * Vérifier la disponibilité d'un produit
   */
  async checkAvailability(
    productId: string,
    quantity: number = 1,
  ): Promise<{
    available: boolean;
    stock: number;
    estimatedRestock?: Date | null;
  }> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        stockQuantity: true,
        isActive: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (!product.isActive) {
      return {
        available: false,
        stock: product.stockQuantity,
        estimatedRestock: null,
      };
    }

    const available = product.stockQuantity >= quantity;

    return {
      available,
      stock: product.stockQuantity,
      estimatedRestock: null,
    };
  }

  /**
   * Vérifier la disponibilité en lot
   */
  async batchCheckAvailability(
    checks: Array<{ productId: string; quantity: number }>,
  ): Promise<
    Array<{
      productId: string;
      available: boolean;
      stock: number;
      requested: number;
      estimatedRestock?: Date | null;
    }>
  > {
    const productIds = checks.map((c) => c.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        stockQuantity: true,
        isActive: true,
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    return checks.map((check) => {
      const product = productMap.get(check.productId);
      if (!product) {
        return {
          productId: check.productId,
          available: false,
          stock: 0,
          requested: check.quantity,
          estimatedRestock: null,
        };
      }

      const available =
        product.isActive && product.stockQuantity >= check.quantity;

      return {
        productId: check.productId,
        available,
        stock: product.stockQuantity,
        requested: check.quantity,
        estimatedRestock: null,
      };
    });
  }

  // ==================== UTILITAIRES ====================

  /**
   * Invalider le cache d'un produit
   */
  private async invalidateProductCache(productId: string): Promise<void> {
    const cacheKeys = [
      `product:${productId}`,
      `product:stock:${productId}`,
      `stock:alerts:${productId}`,
    ];

    await Promise.all(cacheKeys.map((key) => this.redis.del(key)));
  }

  // ==================== STATISTIQUES ====================

  /**
   * Obtenir les statistiques de stock pour un manager
   */
  async getStockStats(managerId: string): Promise<{
    totalProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalMovements: number;
    recentMovements: any[];
    alertsCount: number;
  }> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Récupérer les produits du manager
    const products = await this.prisma.product.findMany({
      where: {
        managerProfileId: managerId,
        isActive: true,
        isDeleted: false,
      },
      select: {
        id: true,
        stockQuantity: true,
        isOutOfStock: true,
      },
    });

    const totalProducts = products.length;
    const lowStockProducts = products.filter(
      (p) => p.stockQuantity > 0 && p.stockQuantity <= 5,
    ).length;
    const outOfStockProducts = products.filter((p) => p.isOutOfStock).length;

    // Récupérer les mouvements récents
    const recentMovements = await this.prisma.stockMovement.findMany({
      where: {
        product: {
          managerProfileId: managerId,
        },
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            reference: true,
          },
        },
      },
    });

    // Compter les alertes non résolues
    const alertsCount = await this.prisma.stockAlert.count({
      where: {
        product: {
          managerProfileId: managerId,
        },
        isResolved: false,
      },
    });

    return {
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalMovements: recentMovements.length,
      recentMovements,
      alertsCount,
    };
  }
}
