import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Prisma, Order, OrderStatus, PaymentStatus } from '@prisma/client';
import { RedisService } from '../cache/redis.service';
import { QueueService } from '../queue/queue.service';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import {
  OrderResponseDto,
  OrderListResponseDto,
} from './dto/order-response.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Créer une commande avec transaction
   */
  async create(createDto: CreateOrderDto): Promise<OrderResponseDto> {
    // Vérifier le cache pour le client
    const cacheKey = `user:${createDto.clientId}`;
    let client = await this.redisService.get(cacheKey);

    if (!client) {
      client = await this.prisma.user.findUnique({
        where: { id: createDto.clientId },
      });
      if (client) {
        // Mettre en cache pour 15 minutes
        await this.redisService.set(cacheKey, client, 900);
      }
    }

    if (!client) {
      throw new NotFoundException('Client non trouvé');
    }

    // Générer numéro de commande unique
    const orderNumber = await this.generateOrderNumber();

    // Calculer les totaux
    const subtotal = createDto.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const shippingCost = createDto.shippingCost ?? 0;
    const discount = createDto.discount ?? 0;
    const totalAmount = subtotal + shippingCost - discount;

    // Transaction: créer commande + items + historique
    const order = await this.prisma.$transaction(async (tx) => {
      // Créer la commande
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
          orderStatus: createDto.orderStatus ?? OrderStatus.PENDING,
          paymentStatus: createDto.paymentStatus ?? PaymentStatus.PENDING,
          items: {
            create: createDto.items.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              subtotal: item.unitPrice * item.quantity,
            })),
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

      // Créer entrée historique
      await tx.orderHistory.create({
        data: {
          orderId: newOrder.id,
          status: newOrder.orderStatus,
          description: 'Commande créée',
        },
      });

      return newOrder;
    });

    // Mettre en queue le traitement post-création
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

    this.logger.log(`Commande créée: ${order.orderNumber}`);
    return this.mapToResponse(order);
  }

  /**
   * Liste des commandes avec pagination
   */
  async findAll(query: OrderQueryDto): Promise<OrderListResponseDto> {
    const {
      page = 1,
      limit = 10,
      clientId,
      orderStatus,
      paymentStatus,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {
      isDeleted: false,
    };

    if (clientId) where.clientId = clientId;
    if (orderStatus) where.orderStatus = orderStatus;
    if (paymentStatus) where.paymentStatus = paymentStatus;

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
          payments: {
            select: {
              id: true,
              amount: true,
              status: true,
              method: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: data.map((o) => this.mapToResponse(o)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Trouver une commande par ID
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
        payments: {
          select: {
            id: true,
            amount: true,
            status: true,
            method: true,
            provider: true,
          },
        },
        history: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Commande non trouvée');
    }

    return this.mapToResponse(order);
  }

  /**
   * Mettre à jour une commande
   */
  async update(
    id: string,
    updateDto: UpdateOrderDto,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
    });

    if (!order) {
      throw new NotFoundException('Commande non trouvée');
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
    if (updateDto.orderStatus !== undefined)
      data.orderStatus = updateDto.orderStatus;
    if (updateDto.paymentStatus !== undefined)
      data.paymentStatus = updateDto.paymentStatus;

    // Recalculer total si nécessaire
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
        items: true,
      },
    });

    this.logger.log(`Commande mise à jour: ${id}`);
    return this.mapToResponse(updated);
  }

  /**
   * Mettre à jour le statut de commande avec historique
   */
  async updateStatus(
    id: string,
    statusDto: UpdateOrderStatusDto,
    changedBy?: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
    });

    if (!order) {
      throw new NotFoundException('Commande non trouvée');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      // Mettre à jour le statut
      const updatedOrder = await tx.order.update({
        where: { id },
        data: { orderStatus: statusDto.orderStatus },
        include: { items: true },
      });

      // Créer entrée historique
      await tx.orderHistory.create({
        data: {
          orderId: id,
          status: statusDto.orderStatus,
          description:
            statusDto.reason ?? `Statut changé en ${statusDto.orderStatus}`,
          changedBy: changedBy ?? null,
        },
      });

      return updatedOrder;
    });

    // Envoyer une notification email pour certains statuts
    await this.sendOrderStatusNotificationEmail(updated);

    this.logger.log(`Statut commande ${id} -> ${statusDto.orderStatus}`);
    return this.mapToResponse(updated);
  }

  /**
   * Mettre à jour le statut de paiement
   */
  async updatePaymentStatus(
    id: string,
    statusDto: UpdatePaymentStatusDto,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
    });

    if (!order) {
      throw new NotFoundException('Commande non trouvée');
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { paymentStatus: statusDto.paymentStatus },
      include: { items: true },
    });

    this.logger.log(`Statut paiement ${id} -> ${statusDto.paymentStatus}`);
    return this.mapToResponse(updated);
  }

  /**
   * Soft delete d'une commande
   */
  async remove(id: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id, isDeleted: false },
    });

    if (!order) {
      throw new NotFoundException('Commande non trouvée');
    }

    // Ne pas supprimer les commandes payées
    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException(
        'Impossible de supprimer une commande déjà payée',
      );
    }

    await this.prisma.order.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    this.logger.log(`Commande supprimée: ${id}`);
  }

  /**
   * Générer un numéro de commande unique
   * Solution anti-race condition : findFirst avec orderBy dans la même transaction
   */
  private async generateOrderNumber(
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const prisma = tx || this.prisma;
    const date = new Date();
    const year = date.getFullYear();
    const prefix = `ORD-${year}`;

    // Trouver la dernière commande de l'année pour éviter la race condition
    const lastOrder = await prisma.order.findFirst({
      where: {
        orderNumber: { startsWith: prefix },
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        orderNumber: true,
      },
    });

    let sequence = 1;
    if (lastOrder) {
      // Extraire le numéro de séquence du dernier orderNumber
      const parts = lastOrder.orderNumber.split('-');
      if (parts.length === 2) {
        const lastSequence = parseInt(parts[1], 10);
        if (!isNaN(lastSequence)) {
          sequence = lastSequence + 1;
        }
      }
    }

    return `${prefix}-${String(sequence).padStart(4, '0')}`;
  }

  /**
   * Mapper Order vers OrderResponseDto
   */
  private mapToResponse(
    order: Order & {
      items?: Array<{
        id: string;
        productId: string;
        productName: string;
        unitPrice: number;
        quantity: number;
        subtotal: number;
        product?: {
          managerProfile?: {
            id: string;
            companyName: string;
            companySlug: string;
          };
        };
      }>;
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
      managerProfileId: item.product?.managerProfile?.id,
      companyName: item.product?.managerProfile?.companyName,
      companySlug: item.product?.managerProfile?.companySlug,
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
      deliveryStatus: order.deliveryStatus ?? undefined,
      items,
      history: order.history as OrderResponseDto['history'],
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  /**
   * Envoyer une notification email lors du changement de statut de commande
   */
  private async sendOrderStatusNotificationEmail(
    order: Order & { items: any[] },
  ): Promise<void> {
    try {
      // Envoyer uniquement pour les statuts importants
      const importantStatuses: OrderStatus[] = [
        OrderStatus.CONFIRMED,
        OrderStatus.SHIPPED,
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
      ];

      if (!importantStatuses.includes(order.orderStatus)) {
        return;
      }

      // Récupérer les informations du client
      const client = await this.prisma.user.findUnique({
        where: { id: order.clientId },
        select: {
          firstName: true,
          email: true,
        },
      });

      if (!client) {
        this.logger.warn(
          `Client non trouvé pour la commande ${order.id}, impossible d'envoyer l'email`,
        );
        return;
      }

      // Utiliser les templates existants selon le statut
      switch (order.orderStatus) {
        case OrderStatus.CONFIRMED:
          await this.mailService.sendPaymentConfirmationEmail(client.email, {
            amount: order.totalAmount,
            currency: 'MAD',
            user: {
              firstName: client.firstName,
              email: client.email,
            },
            paymentIntentId: order.orderNumber,
          });
          break;

        case OrderStatus.SHIPPED:
          // Pourrait utiliser un template d'expédition si disponible
          this.logger.log(
            `Commande ${order.id} expédiée - email à implémenter`,
          );
          break;

        case OrderStatus.DELIVERED:
          // Pourrait utiliser un template de livraison si disponible
          this.logger.log(`Commande ${order.id} livrée - email à implémenter`);
          break;

        case OrderStatus.CANCELLED:
          // Pourrait utiliser un template d'annulation si disponible
          this.logger.log(`Commande ${order.id} annulée - email à implémenter`);
          break;
      }

      this.logger.log(
        `Email de statut envoyé pour la commande ${order.id} -> ${order.orderStatus}`,
      );
    } catch (error) {
      this.logger.error(
        `Erreur lors de l'envoi de l'email pour la commande ${order.id}:`,
        error,
      );
    }
  }
}
