// orders.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { Prisma, Order, OrderStatus, PaymentStatus } from '@prisma/client';
import { RedisService } from '@/cache/redis.service';
import { QueueService } from '@/queue/queue.service';
import { MailService } from '@/mail/mail.service';
import { NotificationsService } from '@/notifications/notifications.service';
import { AnalyticsGateway } from '@/analytics/analytics.gateway';
import {
  CreateOrderDto,
  OrderResponseDto,
  OrderQueryDto,
  OrderListResponseDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto';

// ============================================================================
// ORDERS SERVICE
//
// Création :
//   - CLIENT pour lui-même ou ADMIN uniquement (vérifié dans le controller)
//   - Règle de visibilité complète : product.isActive + !isDeleted + managerProfile.isActive + companyIsActive
//   - Snapshot prix figé — aucune modification rétroactive
//   - Snapshot managerProfileId dans chaque OrderItem pour filtrage manager
//   - Transaction Serializable : vérif stock → création → mouvements ORDER
//
//  statuts :
//   - isValidStatusTransition() appliqué PARTOUT — une seule méthode updateStatus
//   - PENDING → CONFIRMED | CANCELLED
//   - CONFIRMED → PROCESSING | CANCELLED
//   - PROCESSING → SHIPPED | CANCELLED
//   - SHIPPED → DELIVERED
//   - DELIVERED / CANCELLED → aucune transition
//   - Annulation remet en stock via StockMovement RETURN si statut < SHIPPED
//
// Visibilité :
//   - CLIENT voit uniquement ses commandes
//   - MANAGER voit uniquement les commandes contenant ses produits, items filtrés
//   - ADMIN voit tout
//
// Suppression :
//   - Soft delete uniquement
//   - Commande PAID non supprimable
//
// Cron annulation auto :
//   - Toutes les 30 min : annule les commandes PENDING + paymentStatus PENDING > 60 min
// ============================================================================

// Type interne pour les items avec données produit/manager
interface OrderItemWithManagerData {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  managerProfileId?: string | null;
  companyName?: string | null;
  companySlug?: string | null;
  product?: {
    managerProfile?: {
      id: string;
      companyName: string;
      companySlug: string;
    } | null;
  } | null;
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
    private readonly mail: MailService,
    private readonly notificationsService: NotificationsService,
    private readonly analyticsGateway: AnalyticsGateway,
  ) {}

  // ==========================================================================
  // STATUTS — table de transitions unique et centralisée
  // ==========================================================================

  private readonly ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
    [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
    [OrderStatus.DELIVERED]: [],
    [OrderStatus.CANCELLED]: [],
  };

  private isValidStatusTransition(
    current: OrderStatus,
    next: OrderStatus,
  ): boolean {
    return this.ALLOWED_TRANSITIONS[current]?.includes(next) ?? false;
  }

  // ==========================================================================
  // CRÉATION
  // ==========================================================================

  /**
   * Créer une commande
   * - CLIENT pour lui-même ou ADMIN uniquement (vérifié dans le controller)
   * - Règle de visibilité complète sur chaque produit
   * - Snapshot managerProfileId dans chaque OrderItem
   * - Transaction Serializable
   */
  async create(createDto: CreateOrderDto): Promise<OrderResponseDto> {
    // Vérifier le client
    const client = await this.prisma.user.findUnique({
      where: { id: createDto.clientId },
      select: { id: true, isDeleted: true, isActive: true, logoutUntil: true },
    });

    if (!client) throw new NotFoundException('Client non trouvé');
    if (client.isDeleted)
      throw new BadRequestException('Ce compte a été supprimé');
    if (!client.isActive)
      throw new BadRequestException('Ce compte est désactivé');
    if (client.logoutUntil && new Date() < new Date(client.logoutUntil)) {
      throw new BadRequestException('Ce compte est temporairement bloqué');
    }

    const orderNumber = await this.generateOrderNumber();
    const subtotal = createDto.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const shippingCost = createDto.shippingCost ?? 0;
    const discount = createDto.discount ?? 0;
    const totalAmount = subtotal + shippingCost - discount;

    const order = await this.prisma.$transaction(
      async (tx) => {
        const productIds = createDto.items.map((i) => i.productId);

        // Charger les produits avec relations manager pour règle de visibilité complète
        const products = await tx.product.findMany({
          where: { id: { in: productIds } },
          include: {
            managerProfile: {
              select: {
                id: true,
                isActive: true,
                companyIsActive: true,
                companyName: true,
                companySlug: true,
              },
            },
          },
        });

        const productMap = new Map(products.map((p) => [p.id, p]));

        for (const item of createDto.items) {
          const product = productMap.get(item.productId);

          if (!product) {
            throw new BadRequestException(
              `Produit ${item.productId} non trouvé`,
            );
          }

          // Règle de visibilité complète
          if (
            !product.isActive ||
            product.isDeleted ||
            !product.managerProfile?.isActive ||
            !product.managerProfile?.companyIsActive
          ) {
            throw new BadRequestException(
              `Produit "${product.name}" n'est plus disponible`,
            );
          }

          if (product.stockQuantity < item.quantity) {
            throw new BadRequestException(
              `Stock insuffisant pour "${product.name}". Disponible : ${product.stockQuantity}`,
            );
          }
        }

        const newOrder = await tx.order.create({
          data: {
            orderNumber,
            clientId: createDto.clientId,
            clientName: createDto.clientName,
            clientPhone: createDto.clientPhone,
            clientEmail: createDto.clientEmail,
            subtotal,
            shippingCost,
            discount,
            totalAmount,
            orderStatus: OrderStatus.PENDING,
            paymentStatus: PaymentStatus.PENDING,
            items: {
              create: createDto.items.map((item) => {
                const product = productMap.get(item.productId)!;
                return {
                  productId: item.productId,
                  productName: item.productName,
                  unitPrice: item.unitPrice, // snapshot — figé à la création
                  quantity: item.quantity,
                  subtotal: item.unitPrice * item.quantity,
                  // Snapshot manager pour filtrage sans jointure coûteuse
                  managerProfileId: product.managerProfile?.id ?? null,
                  companyName: product.managerProfile?.companyName ?? null,
                  companySlug: product.managerProfile?.companySlug ?? null,
                };
              }),
            },
          },
          include: {
            items: {
              include: {
                product: {
                  select: {
                    managerProfile: {
                      select: {
                        id: true,
                        companyName: true,
                        companySlug: true,
                      },
                    },
                  },
                },
              },
            },
          },
        });

        for (const item of createDto.items) {
          const product = productMap.get(item.productId)!;
          const oldStock = product.stockQuantity;
          const newStock = oldStock - item.quantity;

          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: { decrement: item.quantity },
              isOutOfStock: newStock <= 0,
              totalSold: { increment: item.quantity },
            },
          });

          await tx.stockMovement.create({
            data: {
              product: { connect: { id: item.productId } },
              quantity: item.quantity,
              oldStock,
              newStock,
              type: 'ORDER',
              reason: `Commande ${orderNumber}`,
              reference: newOrder.id,
              createdBy: createDto.clientId,
            },
          });
        }

        await tx.orderHistory.create({
          data: {
            orderId: newOrder.id,
            status: OrderStatus.PENDING,
            description: 'Commande créée',
          },
        });

        return newOrder;
      },
      { isolationLevel: 'Serializable', maxWait: 5000, timeout: 10000 },
    );

    // Post-transaction asynchrone
    await this.queueService.addCriticalJob(
      {
        type: 'ORDER_PROCESSING',
        orderId: order.id,
        orderNumber: order.orderNumber,
        clientId: createDto.clientId,
        totalAmount: order.totalAmount,
      },
      2,
    );

    this.logger.log(`Commande créée : ${order.orderNumber}`);
    return this.mapToResponse(order);
  }

  // ==========================================================================
  // LECTURE
  // ==========================================================================

  /**
   * Liste des commandes
   * - CLIENT : filtré par clientId (appliqué dans le controller)
   * - MANAGER : filtré par managerProfileId (appliqué dans le controller)
   * - ADMIN : toutes les commandes
   */
  async findAll(
    query: OrderQueryDto & { managerProfileId?: string },
  ): Promise<OrderListResponseDto> {
    const {
      page = 1,
      limit = 10,
      clientId,
      orderStatus,
      paymentStatus,
      managerProfileId,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { isDeleted: false };

    if (clientId) where.clientId = clientId;
    if (orderStatus) where.orderStatus = orderStatus;
    if (paymentStatus) where.paymentStatus = paymentStatus;

    // Filtrage manager : commandes contenant ses produits
    if (managerProfileId) {
      where.items = {
        some: { managerProfileId },
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            include: {
              product: {
                select: {
                  managerProfile: {
                    select: { id: true, companyName: true, companySlug: true },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    // Si filtrage manager : ne retourner que les items du manager dans chaque commande
    const mappedData = managerProfileId
      ? data.map((o) => {
          const filtered = {
            ...o,
            items: o.items.filter(
              (i: { managerProfileId: string | null }) =>
                i.managerProfileId === managerProfileId,
            ),
          };
          return this.mapToResponse(filtered);
        })
      : data.map((o) => this.mapToResponse(o));

    return {
      data: mappedData,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Détail d'une commande
   */
  async findOne(id: string): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
      include: {
        items: {
          include: {
            product: {
              select: {
                managerProfile: {
                  select: { id: true, companyName: true, companySlug: true },
                },
              },
            },
          },
        },
        history: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');
    return this.mapToResponse(order);
  }

  /**
   * Vérifier si un utilisateur peut voir une commande
   */
  async canViewOrder(
    orderId: string,
    userId: string,
    userRole: string,
  ): Promise<boolean> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { clientId: true, items: { select: { managerProfileId: true } } },
    });

    if (!order) return false;
    if (userRole === 'ADMIN') return true;
    if (userRole === 'CLIENT') return order.clientId === userId;
    if (userRole === 'MANAGER') {
      return order.items.some((item) => item.managerProfileId === userId);
    }
    return false;
  }

  // ==========================================================================
  // MODIFICATION
  // ==========================================================================

  /**
   * Modifier le contenu d'une commande (infos client, shipping, discount)
   * - CLIENT propriétaire ou ADMIN uniquement (vérifié dans le controller)
   * - Commande CANCELLED non modifiable
   * - Les prix des articles ne sont jamais modifiables (snapshot figé)
   */
  async update(
    id: string,
    updateDto: UpdateOrderDto,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');

    if (order.orderStatus === OrderStatus.CANCELLED) {
      throw new BadRequestException(
        'Impossible de modifier une commande annulée',
      );
    }

    if (order.orderStatus === OrderStatus.DELIVERED) {
      throw new BadRequestException(
        'Impossible de modifier une commande livrée',
      );
    }

    const data: Prisma.OrderUpdateInput = {};
    if (updateDto.clientName !== undefined)
      data.clientName = updateDto.clientName;
    if (updateDto.clientPhone !== undefined)
      data.clientPhone = updateDto.clientPhone;
    if (updateDto.clientEmail !== undefined)
      data.clientEmail = updateDto.clientEmail;
    if (updateDto.shippingCost !== undefined)
      data.shippingCost = updateDto.shippingCost;
    if (updateDto.discount !== undefined) data.discount = updateDto.discount;

    if (
      updateDto.shippingCost !== undefined ||
      updateDto.discount !== undefined
    ) {
      data.totalAmount =
        order.subtotal +
        (updateDto.shippingCost ?? order.shippingCost) +
        order.taxAmount -
        (updateDto.discount ?? order.discount);
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data,
      include: {
        items: {
          include: {
            product: {
              select: {
                managerProfile: {
                  select: { id: true, companyName: true, companySlug: true },
                },
              },
            },
          },
        },
      },
    });

    this.logger.log(`Commande mise à jour : ${id}`);
    return this.mapToResponse(updated);
  }

  /**
   * Mettre à jour le statut de commande
   * - Validation isValidStatusTransition() appliquée SYSTÉMATIQUEMENT
   * - ADMIN et MANAGER uniquement (vérifié dans le controller)
   * - Si annulation : remise en stock via cancelOrder
   */
  async updateStatus(
    id: string,
    statusDto: UpdateOrderStatusDto,
    changedBy: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
      include: { items: true },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');

    // Validation obligatoire — aucune exception
    if (
      !this.isValidStatusTransition(order.orderStatus, statusDto.orderStatus)
    ) {
      throw new BadRequestException(
        `Transition invalide : ${order.orderStatus} → ${statusDto.orderStatus}`,
      );
    }

    // Si annulation → déléguer à cancelOrder pour la remise en stock
    if (statusDto.orderStatus === OrderStatus.CANCELLED) {
      return this.cancelOrder(id, statusDto.reason, changedBy);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id },
        data: { orderStatus: statusDto.orderStatus },
        include: {
          items: {
            include: {
              product: {
                select: {
                  managerProfile: {
                    select: { id: true, companyName: true, companySlug: true },
                  },
                },
              },
            },
          },
        },
      });

      await tx.orderHistory.create({
        data: {
          orderId: id,
          status: statusDto.orderStatus,
          description:
            statusDto.reason ?? `Statut changé en ${statusDto.orderStatus}`,
          changedBy,
        },
      });

      return updatedOrder;
    });

    // ==================== ÉMISSION WEBSOCKET TEMPS RÉEL ====================
    const managerProfileIds = [
      ...new Set(
        order.items.map((item) => item.managerProfileId).filter(Boolean),
      ),
    ];

    for (const managerId of managerProfileIds) {
      this.analyticsGateway.emitDashboardUpdate(managerId, {
        type: 'ORDER_STATUS_CHANGE',
        orderId: id,
        orderNumber: order.orderNumber,
        newStatus: statusDto.orderStatus,
        previousStatus: order.orderStatus,
      });
    }

    this.analyticsGateway.emitDashboardUpdate(null, {
      type: 'ORDER_STATUS_CHANGE',
      orderId: id,
      orderNumber: order.orderNumber,
      newStatus: statusDto.orderStatus,
      previousStatus: order.orderStatus,
      managerIds: managerProfileIds,
    });

    // Email asynchrone pour statuts importants
    await this.sendStatusNotification(updated, statusDto.orderStatus);

    this.logger.log(`Statut commande ${id} → ${statusDto.orderStatus}`);
    return this.mapToResponse(updated);
  }

  /**
   * Mettre à jour le statut de paiement
   * - ADMIN uniquement (vérifié dans le controller)
   */
  async updatePaymentStatus(
    id: string,
    statusDto: UpdatePaymentStatusDto,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
      include: { items: true },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');

    const updated = await this.prisma.order.update({
      where: { id },
      data: { paymentStatus: statusDto.paymentStatus },
      include: {
        items: {
          include: {
            product: {
              select: {
                managerProfile: {
                  select: { id: true, companyName: true, companySlug: true },
                },
              },
            },
          },
        },
      },
    });

    // Émettre mise à jour pour les managers concernés
    const managerProfileIds = [
      ...new Set(
        order.items.map((item) => item.managerProfileId).filter(Boolean),
      ),
    ];

    for (const managerId of managerProfileIds) {
      this.analyticsGateway.emitDashboardUpdate(managerId, {
        type: 'PAYMENT_STATUS_CHANGE',
        orderId: id,
        orderNumber: order.orderNumber,
        newPaymentStatus: statusDto.paymentStatus,
        previousPaymentStatus: order.paymentStatus,
      });
    }

    this.analyticsGateway.emitDashboardUpdate(null, {
      type: 'PAYMENT_STATUS_CHANGE',
      orderId: id,
      orderNumber: order.orderNumber,
      newPaymentStatus: statusDto.paymentStatus,
      previousPaymentStatus: order.paymentStatus,
      managerIds: managerProfileIds,
    });

    this.logger.log(`Statut paiement ${id} → ${statusDto.paymentStatus}`);
    return this.mapToResponse(updated);
  }

  // ==========================================================================
  // ANNULATION
  // ==========================================================================

  /**
   * Annuler une commande — remise en stock si statut < SHIPPED
   * Appelé par updateStatus quand la transition vers CANCELLED est demandée
   */
  async cancelOrder(
    id: string,
    reason?: string,
    changedBy?: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
      include: { items: true },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');

    if (
      !this.isValidStatusTransition(order.orderStatus, OrderStatus.CANCELLED)
    ) {
      throw new BadRequestException(
        `Impossible d'annuler une commande ${order.orderStatus}`,
      );
    }

    const cancelled = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: { orderStatus: OrderStatus.CANCELLED },
        include: {
          items: {
            include: {
              product: {
                select: {
                  managerProfile: {
                    select: { id: true, companyName: true, companySlug: true },
                  },
                },
              },
            },
          },
        },
      });

      // Remise en stock — uniquement si statut < SHIPPED (garanti par isValidStatusTransition)
      for (const item of order.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (product) {
          const oldStock = product.stockQuantity;
          const newStock = oldStock + item.quantity;

          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: { increment: item.quantity },
              isOutOfStock: newStock <= 0,
            },
          });

          await tx.stockMovement.create({
            data: {
              product: { connect: { id: item.productId } },
              quantity: item.quantity,
              oldStock,
              newStock,
              type: 'RETURN',
              reason: `Annulation commande ${order.orderNumber}${reason ? ` : ${reason}` : ''}`,
              reference: order.id,
              createdBy: changedBy ?? 'system',
            },
          });
        }
      }

      await tx.orderHistory.create({
        data: {
          orderId: id,
          status: OrderStatus.CANCELLED,
          description: `Commande annulée${reason ? ` : ${reason}` : ''}`,
          changedBy: changedBy ?? null,
        },
      });

      return updated;
    });

    // Émettre mise à jour pour les managers concernés
    const managerProfileIds = [
      ...new Set(
        order.items.map((item) => item.managerProfileId).filter(Boolean),
      ),
    ];

    for (const managerId of managerProfileIds) {
      this.analyticsGateway.emitDashboardUpdate(managerId, {
        type: 'ORDER_CANCELLED',
        orderId: id,
        orderNumber: order.orderNumber,
        reason,
      });
    }

    this.analyticsGateway.emitDashboardUpdate(null, {
      type: 'ORDER_CANCELLED',
      orderId: id,
      orderNumber: order.orderNumber,
      reason,
      managerIds: managerProfileIds,
    });

    this.logger.log(`Commande ${id} annulée${reason ? ` : ${reason}` : ''}`);
    return this.mapToResponse(cancelled);
  }

  // ==========================================================================
  // SUPPRESSION (soft delete)
  // ==========================================================================

  async remove(id: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');

    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException(
        'Impossible de supprimer une commande payée',
      );
    }

    await this.prisma.order.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });

    this.logger.log(`Commande supprimée (soft) : ${id}`);
  }

  // ==========================================================================
  // REMBOURSEMENT PARTIEL — ADMIN uniquement
  // ==========================================================================

  async partialRefund(
    orderId: string,
    itemsToRefund: { itemId: string; quantity: number; reason?: string }[],
    processedBy: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId, isDeleted: false },
      include: { items: true },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');

    if (order.paymentStatus !== PaymentStatus.PAID) {
      throw new BadRequestException(
        'Impossible de rembourser une commande non payée',
      );
    }

    const refunded = await this.prisma.$transaction(async (tx) => {
      let refundTotal = 0;

      for (const refund of itemsToRefund) {
        const item = order.items.find((i) => i.id === refund.itemId);
        if (!item) continue;

        refundTotal += item.unitPrice * refund.quantity;

        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });
        if (product) {
          const oldStock = product.stockQuantity;
          const newStock = oldStock + refund.quantity;

          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: { increment: refund.quantity },
              isOutOfStock: newStock <= 0,
            },
          });

          await tx.stockMovement.create({
            data: {
              product: { connect: { id: item.productId } },
              quantity: refund.quantity,
              oldStock,
              newStock,
              type: 'RETURN',
              reason: `Remboursement partiel : ${refund.reason ?? 'Sans motif'}`,
              reference: orderId,
              createdBy: processedBy,
            },
          });
        }
      }

      return tx.order.update({
        where: { id: orderId },
        data: {
          subtotal: { decrement: refundTotal },
          totalAmount: { decrement: refundTotal },
        },
        include: {
          items: {
            include: {
              product: {
                select: {
                  managerProfile: {
                    select: { id: true, companyName: true, companySlug: true },
                  },
                },
              },
            },
          },
        },
      });
    });

    return this.mapToResponse(refunded);
  }

  // ==========================================================================
  // EXPORT CSV
  // ==========================================================================

  async exportOrdersToCsv(params: {
    startDate?: Date;
    endDate?: Date;
    orderStatus?: OrderStatus;
    managerId?: string;
    clientId?: string;
  }): Promise<string> {
    const { startDate, endDate, orderStatus, managerId, clientId } = params;

    const where: Prisma.OrderWhereInput = { isDeleted: false };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) (where.createdAt as Prisma.DateTimeFilter).gte = startDate;
      if (endDate) (where.createdAt as Prisma.DateTimeFilter).lte = endDate;
    }
    if (orderStatus) where.orderStatus = orderStatus;
    if (clientId) where.clientId = clientId;
    if (managerId) {
      where.items = { some: { managerProfileId: managerId } };
    }

    const orders = await this.prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const headers = [
      'OrderNumber',
      'ClientName',
      'ClientEmail',
      'TotalAmount',
      'OrderStatus',
      'PaymentStatus',
      'CreatedAt',
      'ItemsCount',
    ];

    const rows = orders.map((o) => [
      o.orderNumber,
      o.clientName,
      o.clientEmail,
      o.totalAmount,
      o.orderStatus,
      o.paymentStatus,
      o.createdAt.toISOString(),
      0,
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  // ==========================================================================
  // CRON — annulation automatique PENDING non payées > 60 min
  // ==========================================================================

  async autoCancelPendingOrders(): Promise<void> {
    const sixtyMinutesAgo = new Date(Date.now() - 60 * 60 * 1000);

    const pendingOrders = await this.prisma.order.findMany({
      where: {
        orderStatus: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        createdAt: { lt: sixtyMinutesAgo },
        isDeleted: false,
      },
      select: { id: true, orderNumber: true },
    });

    for (const order of pendingOrders) {
      try {
        await this.cancelOrder(
          order.id,
          'Annulation automatique — paiement non reçu dans les 60 minutes',
          'system',
        );
        this.logger.log(
          `Commande ${order.orderNumber} annulée automatiquement`,
        );
      } catch (error) {
        this.logger.error(
          `Erreur annulation auto commande ${order.id} :`,
          error,
        );
      }
    }
  }

  // ==========================================================================
  // UTILITAIRES PRIVÉS
  // ==========================================================================

  private async generateOrderNumber(
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const prisma = tx ?? this.prisma;
    const year = new Date().getFullYear();
    const prefix = `ORD-${year}`;

    const lastOrder = await prisma.order.findFirst({
      where: { orderNumber: { startsWith: prefix } },
      orderBy: { createdAt: 'desc' },
      select: { orderNumber: true },
    });

    let sequence = 1;
    if (lastOrder) {
      const parts = lastOrder.orderNumber.split('-');
      const last = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(last)) sequence = last + 1;
    }

    return `${prefix}-${String(sequence).padStart(4, '0')}`;
  }

  private async sendStatusNotification(
    order: Order & { items: OrderItemWithManagerData[] },
    status: OrderStatus,
  ): Promise<void> {
    const importantStatuses: OrderStatus[] = [
      OrderStatus.CONFIRMED,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
      OrderStatus.CANCELLED,
    ];

    if (!importantStatuses.includes(status)) return;

    try {
      await this.queueService.addEmailJob({
        to: [order.clientEmail],
        subject: `Commande #${order.orderNumber} — statut mis à jour`,
        html: this.mail.renderOrderStatusHtml({
          userName: order.clientName || order.clientEmail,
          orderNumber: order.orderNumber,
          status,
          message: `Votre commande est maintenant passée au statut ${status}.`,
        }),
        metadata: {
          type: 'ORDER_STATUS_UPDATE',
          source: 'orders',
          jobId: order.id,
        },
      });
    } catch (error) {
      this.logger.error(
        `Erreur envoi email statut commande ${order.id} :`,
        error,
      );
    }
  }
  private mapToResponse(
    order: Order & {
      items?: OrderItemWithManagerData[];
      history?: unknown[];
    },
  ): OrderResponseDto {
    const items = (order.items ?? []).map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      subtotal: item.subtotal,
      managerProfileId:
        item.managerProfileId ?? item.product?.managerProfile?.id,
      companyName:
        item.companyName ?? item.product?.managerProfile?.companyName,
      companySlug:
        item.companySlug ?? item.product?.managerProfile?.companySlug,
    }));

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      clientId: order.clientId,
      clientName: order.clientName,
      clientPhone: order.clientPhone,
      clientEmail: order.clientEmail,
      subtotal: order.subtotal,
      shippingCost: order.shippingCost,
      taxAmount: order.taxAmount,
      discount: order.discount,
      totalAmount: order.totalAmount,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      deliveryStatus:
        (order as { deliveryStatus?: string | null }).deliveryStatus ??
        undefined,
      items,
      history: order.history as OrderResponseDto['history'],
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
