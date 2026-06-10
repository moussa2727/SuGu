// orders.service.ts
// ============================================================================
// ORDERS SERVICE - Version avec types Prisma natifs
// ============================================================================

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  OrderStatus,
  PaymentStatus,
  Order,
  OrderItem,
  Prisma,
} from '@prisma/client';

import {
  AppEventsService,
  OrderWithRelations,
} from '@/common/events/app-events.service';
import { PrismaService } from '@/database/prisma.service';
import { CurrentUser } from '@/interfaces/current-user.interface';
import { QueueService } from '@/queue/queue.service';

import {
  CommissionQueryDto,
  CommissionSummaryDto,
  CreateOrderDto,
  OrderListResponseDto,
  OrderQueryDto,
  OrderResponseDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto';

// Allowed status transitions
const ALLOWED_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

// Full include used for every order fetch
const ORDER_INCLUDE = {
  client: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
    },
  },
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          managerProfileId: true,
        },
      },
    },
  },
  history: true,
} as const;

type OrderWithIncludes = Prisma.OrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly appEvents: AppEventsService,
    private readonly queueService: QueueService,
  ) {}

  // ── Helper ───────────────────────────────────────────────────────────────────

  private getClientFullName(
    client: { firstName: string; lastName: string } | null,
  ): string {
    if (!client) return '';
    return `${client.firstName} ${client.lastName}`.trim();
  }

  // ── Create ──────────────────────────────────────────────────────────────────

  async create(
    dto: CreateOrderDto,
    user: CurrentUser,
  ): Promise<OrderResponseDto> {
    const recentOrder = await this.prisma.order.findFirst({
      where: {
        clientId: user.id,
        orderStatus: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED] },
        createdAt: { gte: new Date(Date.now() - 5 * 60 * 1000) },
      },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    const productIds = dto.items.map((i) => i.productId);

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true, deletedAt: null },
      select: {
        id: true,
        name: true,
        price: true,
        discountPrice: true,
        stockQuantity: true,
        managerProfileId: true,
        managerProfile: {
          select: { companyName: true, companySlug: true },
        },
      },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = productIds.filter((id) => !foundIds.includes(id));
      throw new BadRequestException(
        `One or more products are unavailable or do not exist: ${missingIds.join(', ')}`,
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    const dtoTotal =
      dto.items.reduce((sum, i) => {
        const product = productMap.get(i.productId)!;
        const unitPrice = product.discountPrice ?? product.price;
        return sum + unitPrice * i.quantity;
      }, 0) +
      (dto.shippingCost ?? 0) -
      (dto.discount ?? 0);

    if (recentOrder) {
      const recentTotal = Number(recentOrder.totalAmount);
      const sameItems =
        dto.items.length === recentOrder.items.length &&
        dto.items.every((dtoItem) =>
          recentOrder.items.some(
            (recentItem) =>
              recentItem.productId === dtoItem.productId &&
              recentItem.quantity === dtoItem.quantity,
          ),
        );

      if (recentTotal === dtoTotal && sameItems) {
        this.logger.debug(
          `Returning existing recent order ${recentOrder.orderNumber} for user ${user.id}`,
        );
        return this.mapToResponse(recentOrder);
      }
    }

    const itemsData = dto.items.map((i) => {
      const product = productMap.get(i.productId)!;
      const unitPrice = product.discountPrice ?? product.price;
      return {
        productId: i.productId,
        productName: product.name,
        managerProfileId: product.managerProfileId,
        companyName: product.managerProfile?.companyName ?? null,
        companySlug: product.managerProfile?.companySlug ?? null,
        quantity: i.quantity,
        unitPrice,
        subtotal: unitPrice * i.quantity,
      };
    });

    const subtotal = itemsData.reduce((sum, i) => sum + i.subtotal, 0);
    const shippingCost = dto.shippingCost ?? 0;
    const discount = dto.discount ?? 0;
    const totalAmount = subtotal + shippingCost - discount;
    const orderNumber = this.generateOrderNumber();

    const managerProfileId = products[0]?.managerProfileId ?? 'unknown';

    const order = await this.prisma.$transaction(async (tx) => {
      for (const item of dto.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stockQuantity: true, name: true },
        });

        if (!product) {
          throw new BadRequestException(`Product ${item.productId} not found`);
        }

        if (product.stockQuantity < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for "${product.name}". ` +
              `Requested: ${item.quantity}, Available: ${product.stockQuantity}`,
          );
        }
      }

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          clientId: user.id,
          clientName:
            dto.clientName ?? `${user.firstName} ${user.lastName}`.trim(),
          clientPhone: dto.clientPhone ?? user.phone ?? '',
          clientEmail: dto.clientEmail ?? user.email ?? '',
          orderStatus: dto.orderStatus ?? OrderStatus.PENDING,
          paymentStatus: dto.paymentStatus ?? PaymentStatus.PENDING,
          subtotal,
          shippingCost,
          discount,
          totalAmount,
          items: { create: itemsData },
        },
        include: ORDER_INCLUDE,
      });

      for (const item of dto.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: { decrement: item.quantity },
            totalSold: { increment: item.quantity },
          },
        });
      }

      for (const item of dto.items) {
        const updatedProduct = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stockQuantity: true },
        });

        if (updatedProduct && updatedProduct.stockQuantity <= 0) {
          await tx.product.update({
            where: { id: item.productId },
            data: { isOutOfStock: true },
          });
        }
      }

      await tx.orderHistory.create({
        data: {
          orderId: newOrder.id,
          status: newOrder.orderStatus,
          description: 'Commande créée',
          changedBy: user.id,
        },
      });

      return newOrder;
    });

    // Émission directe de l'ordre Prisma
    this.appEvents.emitOrders({
      type: 'order:created',
      order: order as OrderWithRelations,
      clientId: user.id,
      triggeredBy: user.id,
      orderNumber: order.orderNumber,
    });

    if (dto.paymentStatus === PaymentStatus.PAID) {
      await this.queueService.addInvoiceGenerationJob(order.id, user.id);
    }

    this.logger.log(`Order ${order.orderNumber} created by user ${user.id}`);
    return this.mapToResponse(order);
  }

  // ── FindAll ─────────────────────────────────────────────────────────────────

  async findAll(
    query: OrderQueryDto,
    user: CurrentUser,
  ): Promise<OrderListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = await this.buildWhereClause(query, user);

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc' },
        skip,
        take: limit,
      }) as Promise<OrderWithIncludes[]>,
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders.map((o) => this.mapToResponse(o)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── FindOne ─────────────────────────────────────────────────────────────────

  async findOne(id: string, user: CurrentUser): Promise<OrderResponseDto> {
    const where = await this.buildWhereClause({}, user);
    const order = await this.prisma.order.findFirst({
      where: { ...where, id },
      include: ORDER_INCLUDE,
    });
    if (!order) throw new NotFoundException('Order not found.');
    return this.mapToResponse(order);
  }

  // ── UpdateStatus ─────────────────────────────────────────────────────────────

  async updateStatus(
    id: string,
    dto: UpdateOrderStatusDto,
    user: CurrentUser,
  ): Promise<OrderResponseDto> {
    const scopeWhere = await this.buildManagerOrAdminScope(user);
    const order = await this.prisma.order.findFirst({
      where: { ...scopeWhere, id, deletedAt: null },
      include: ORDER_INCLUDE,
    });
    if (!order) throw new NotFoundException('Order not found.');

    this.validateStatusTransition(order.orderStatus, dto.orderStatus);

    const updated = await this.prisma.order.update({
      where: { id },
      data: { orderStatus: dto.orderStatus },
      include: ORDER_INCLUDE,
    });

    const managerProfileId = this.extractManagerProfileId(order);

    if (dto.orderStatus === OrderStatus.CANCELLED) {
      this.appEvents.emitOrders({
        type: 'order:cancelled',
        orderId: id,
        orderNumber: order.orderNumber,
        clientId: order.clientId,
        managerProfileId,
        reason: dto.reason,
        triggeredBy: user.id,
      });
    } else {
      this.appEvents.emitOrders({
        type: 'order:status_changed',
        orderId: id,
        orderNumber: order.orderNumber,
        oldStatus: order.orderStatus,
        newStatus: dto.orderStatus,
        clientId: order.clientId,
        managerProfileId,
        triggeredBy: user.id,
      });
    }

    return this.mapToResponse(updated);
  }

  // ── UpdatePaymentStatus (ADMIN only) ─────────────────────────────────────────

  async updatePaymentStatus(
    id: string,
    dto: UpdatePaymentStatusDto,
    user?: CurrentUser,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: { id, deletedAt: null },
      include: ORDER_INCLUDE,
    });

    if (!order) throw new NotFoundException('Order not found.');

    this.logger.log(
      `Updating payment status: ${order.paymentStatus} → ${dto.paymentStatus}`,
    );

    const updated = await this.prisma.order.update({
      where: { id },
      data: { paymentStatus: dto.paymentStatus },
      include: ORDER_INCLUDE,
    });

    const managerProfileId = this.extractManagerProfileId(order);

    this.appEvents.emitOrders({
      type: 'order:payment_updated',
      orderId: id,
      orderNumber: order.orderNumber,
      paymentStatus: dto.paymentStatus,
      clientId: order.clientId,
      managerProfileId,
      triggeredBy: user?.id ?? 'system',
    });

    if (dto.paymentStatus === PaymentStatus.PAID && !order.invoiceUrl) {
      await this.queueService.addInvoiceGenerationJob(id, order.clientId);
    }

    return this.mapToResponse(updated);
  }

  // ── Update (notes only) ──────────────────────────────────────────────────────

  async update(
    id: string,
    dto: UpdateOrderDto,
    user: CurrentUser,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: { id, deletedAt: null, clientId: user.id },
    });
    if (!order) throw new NotFoundException('Order not found.');

    if (
      order.orderStatus === OrderStatus.DELIVERED ||
      order.orderStatus === OrderStatus.CANCELLED
    ) {
      throw new BadRequestException('Cannot update a terminal order.');
    }

    const hasChanges = this.hasOrderChanges(order, dto);
    if (!hasChanges) {
      this.logger.debug(
        `No changes detected for order ${id}, returning existing`,
      );
      const existingOrder = await this.prisma.order.findFirst({
        where: { id },
        include: ORDER_INCLUDE,
      });
      return this.mapToResponse(existingOrder as OrderWithIncludes);
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        clientName: dto.clientName,
        clientPhone: dto.clientPhone,
        clientEmail: dto.clientEmail,
      },
      include: ORDER_INCLUDE,
    });

    return this.mapToResponse(updated);
  }

  // ── Remove (soft delete) ─────────────────────────────────────────────────────

  async remove(id: string, user: CurrentUser): Promise<void> {
    const where =
      user.role === 'CLIENT'
        ? { id, clientId: user.id, deletedAt: null }
        : { id, deletedAt: null };

    const order = await this.prisma.order.findFirst({ where });
    if (!order) throw new NotFoundException('Order not found.');

    if (order.deletedAt !== null) {
      this.logger.debug(`Order ${id} already soft-deleted, returning early`);
      return;
    }

    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException('Cannot delete a paid order.');
    }

    await this.prisma.order.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // ── Commission summary ────────────────────────────────────────────────────────

  async getCommissionSummary(
    query: CommissionQueryDto,
    user: CurrentUser,
  ): Promise<CommissionSummaryDto> {
    const days = query.days ?? 14;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const productFilter =
      user.role === 'MANAGER'
        ? { product: { managerProfileId: user.managerProfileId } }
        : {};

    const result = await this.prisma.orderItem.aggregate({
      where: {
        ...productFilter,
        order: {
          orderStatus: OrderStatus.DELIVERED,
          paymentStatus: PaymentStatus.PAID,
          deletedAt: null,
          createdAt: { gte: since },
        },
      },
      _sum: { subtotal: true },
      _count: true,
    });

    return {
      days,
      totalRevenue: Number(result._sum.subtotal ?? 0),
      itemCount: result._count,
      since,
    };
  }

  // ── Auto-cancel cron ─────────────────────────────────────────────────────────

  @Cron(CronExpression.EVERY_30_MINUTES)
  async autoCancelExpiredOrders(): Promise<void> {
    const cutoff = new Date(Date.now() - 60 * 60 * 1000);

    const expired = await this.prisma.order.findMany({
      where: {
        orderStatus: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        deletedAt: null,
        createdAt: { lt: cutoff },
      },
      include: {
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                managerProfileId: true,
              },
            },
          },
        },
        history: true,
      },
    });

    if (expired.length === 0) return;

    await this.prisma.order.updateMany({
      where: { id: { in: expired.map((o) => o.id) } },
      data: { orderStatus: OrderStatus.CANCELLED },
    });

    for (const order of expired) {
      const managerProfileId =
        order.items[0]?.product?.managerProfileId ?? 'unknown';

      this.appEvents.emitOrders({
        type: 'order:cancelled',
        orderId: order.id,
        orderNumber: order.orderNumber,
        clientId: order.clientId,
        managerProfileId,
        reason: 'Auto-cancelled: payment not received within 60 minutes.',
        triggeredBy: 'system',
      });
    }

    this.logger.log(`Auto-cancelled ${expired.length} expired order(s).`);
  }

  // ── Private helpers ───────────────────────────────────────────────────────────

  private validateStatusTransition(from: OrderStatus, to: OrderStatus): void {
    const allowed = ALLOWED_TRANSITIONS[from] ?? [];
    if (!allowed.includes(to)) {
      throw new BadRequestException(
        `Cannot transition order from ${from} to ${to}.`,
      );
    }
  }

  private hasOrderChanges(order: Order, dto: UpdateOrderDto): boolean {
    if (dto.clientName !== undefined && dto.clientName !== order.clientName)
      return true;
    if (dto.clientPhone !== undefined && dto.clientPhone !== order.clientPhone)
      return true;
    if (dto.clientEmail !== undefined && dto.clientEmail !== order.clientEmail)
      return true;
    return false;
  }

  private async buildWhereClause(
    query: Partial<OrderQueryDto>,
    user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    const base: Record<string, unknown> = { deletedAt: null };

    if (user.role === 'CLIENT') {
      base['clientId'] = user.id;
    } else if (user.role === 'MANAGER') {
      base['items'] = {
        some: {
          product: { managerProfileId: user.managerProfileId },
        },
      };
    }

    if (query.status) base['orderStatus'] = query.status;
    if (query.paymentStatus) base['paymentStatus'] = query.paymentStatus;
    if (user.role === 'ADMIN' && query.clientId) {
      base['clientId'] = query.clientId;
    }
    if (query.dateFrom || query.dateTo) {
      base['createdAt'] = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    return base;
  }

  private async buildManagerOrAdminScope(
    user: CurrentUser,
  ): Promise<Record<string, unknown>> {
    if (user.role === 'MANAGER') {
      return {
        items: {
          some: {
            product: { managerProfileId: user.managerProfileId },
          },
        },
      };
    }
    return {};
  }

  private generateOrderNumber(): string {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${ts}-${rand}`;
  }

  private extractManagerProfileId(order: OrderWithIncludes): string {
    return (
      order.items[0]?.managerProfileId ??
      order.items[0]?.product?.managerProfileId ??
      'unknown'
    );
  }

  private mapToResponse(order: OrderWithIncludes): OrderResponseDto {
    const clientFullName = this.getClientFullName(order.client);

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      clientId: order.clientId,
      clientName: clientFullName || order.clientName,
      clientPhone: order.clientPhone || order.client?.phone || '',
      clientEmail: order.clientEmail || order.client?.email || '',
      subtotal: Number(order.subtotal),
      shippingCost: Number(order.shippingCost),
      taxAmount: Number(order.taxAmount),
      discount: Number(order.discount),
      totalAmount: Number(order.totalAmount),
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      deliveryStatus: order.deliveryStatus ?? undefined,
      managerProfileId: this.extractManagerProfileId(order),
      items: (order.items ?? []).map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product?.name ?? item.productName ?? '',
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        subtotal: Number(item.subtotal),
        managerProfileId: item.managerProfileId ?? undefined,
        companyName: item.companyName ?? undefined,
        companySlug: item.companySlug ?? undefined,
      })),
      history: (order.history ?? []).map((h) => ({
        id: h.id,
        orderId: h.orderId,
        status: h.status,
        description: h.description ?? undefined, // null → undefined
        changedBy: h.changedBy ?? undefined,
        createdAt: h.createdAt,
      })),

      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
