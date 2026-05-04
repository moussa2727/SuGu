// ============================================================================
// OrdersService
//
// Business rules:
//  - CLIENT creates orders for themselves only.
//  - Status transitions are strictly linear:
//      PENDING → CONFIRMED | CANCELLED
//      CONFIRMED → SHIPPED | CANCELLED
//      SHIPPED → DELIVERED   (cannot cancel once shipped)
//      DELIVERED | CANCELLED → terminal
//  - Only ADMIN may update paymentStatus.
//  - Soft delete only; PAID orders cannot be deleted.
//  - Auto-cancel cron: every 30 min, cancel PENDING+UNPAID orders >60 min old.
//  - Commission: sum of item subtotals on DELIVERED+PAID orders for manager's
//    products over a rolling N-day window (default 14, max 90).
// ============================================================================

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrderStatus, PaymentStatus, Order, OrderItem } from '@prisma/client';

type OrderWithIncludes = Order & {
  client: { id: string; name: string };
  items: (OrderItem & {
    product: {
      id: string;
      name: string;
      price: number;
      managerProfileId: string;
    };
  })[];
  history: any[];
};

import { AppEventsService } from '@/common/events/app-events.service';
import { PrismaService } from '@/database/prisma.service';
import { CurrentUser } from '@/interfaces/current-user.interface';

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

// Allowed status transitions — enforced on every updateStatus call.
const ALLOWED_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

// Full include used for every order fetch.
const ORDER_INCLUDE = {
  client: { select: { id: true, name: true } },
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

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ── Create ──────────────────────────────────────────────────────────────────

  async create(
    dto: CreateOrderDto,
    user: CurrentUser,
  ): Promise<OrderResponseDto> {
    const productIds = dto.items.map((i) => i.productId);

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true, deletedAt: null },
      select: {
        id: true,
        name: true,
        price: true,
        managerProfileId: true,
        managerProfile: {
          select: { companyName: true, companySlug: true },
        },
      },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException(
        'One or more products are unavailable or do not exist.',
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    const itemsData = dto.items.map((i) => {
      const product = productMap.get(i.productId)!;
      const unitPrice = Number(product.price);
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

    const order: OrderWithIncludes = await this.prisma.order.create({
      data: {
        orderNumber,
        clientId: user.id,
        clientName: dto.clientName,
        clientPhone: dto.clientPhone,
        clientEmail: dto.clientEmail,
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

    this.appEvents.emitOrders({
      type: 'order:created',
      order: this.mapToResponse(order),
      clientId: user.id,
      managerProfileId,
    });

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

    const updated: OrderWithIncludes = await this.prisma.order.update({
      where: { id },
      data: {},
      include: ORDER_INCLUDE,
    });

    return this.mapToResponse(updated);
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

    const managerProfileId = order.items[0]?.managerProfileId ?? 'unknown';

    if (dto.orderStatus === OrderStatus.CANCELLED) {
      this.appEvents.emitOrders({
        type: 'order:cancelled',
        orderId: id,
        clientId: order.clientId,
        managerProfileId,
        reason: dto.reason,
      });
    } else {
      this.appEvents.emitOrders({
        type: 'order:status_changed',
        orderId: id,
        oldStatus: order.orderStatus,
        newStatus: dto.orderStatus,
        clientId: order.clientId,
        managerProfileId,
      });
    }

    return this.mapToResponse(updated);
  }

  // ── UpdatePaymentStatus (ADMIN only) ─────────────────────────────────────────

  async updatePaymentStatus(
    id: string,
    dto: UpdatePaymentStatusDto,
    user: CurrentUser,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: { id, deletedAt: null },
      include: ORDER_INCLUDE,
    });
    if (!order) throw new NotFoundException('Order not found.');

    const updated: OrderWithIncludes = await this.prisma.order.update({
      where: { id },
      data: { paymentStatus: dto.paymentStatus },
      include: ORDER_INCLUDE,
    });

    const managerProfileId =
      (order.items[0] as any)?.product?.company?.managerProfileId ?? 'unknown';

    this.appEvents.emitOrders({
      type: 'order:payment_updated',
      orderId: id,
      paymentStatus: dto.paymentStatus,
      clientId: order.clientId,
      managerProfileId,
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
    const cutoff = new Date(Date.now() - 60 * 60 * 1000); // 60 min ago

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
        (order.items[0] as any)?.product?.company?.managerProfileId ??
        'unknown';

      this.appEvents.emitOrders({
        type: 'order:cancelled',
        orderId: order.id,
        clientId: order.clientId,
        managerProfileId,
        reason: 'Auto-cancelled: payment not received within 60 minutes.',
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
    // ADMIN: no scope restriction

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

  private mapToResponse(order: OrderWithIncludes): OrderResponseDto {
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      clientId: order.clientId,
      clientName: order.clientName,
      clientPhone: order.clientPhone,
      clientEmail: order.clientEmail,
      subtotal: Number(order.subtotal),
      shippingCost: Number(order.shippingCost),
      taxAmount: Number(order.taxAmount),
      discount: Number(order.discount),
      totalAmount: Number(order.totalAmount),
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      deliveryStatus: order.deliveryStatus ?? undefined,
      items: (order.items ?? []).map(
        (
          item: OrderItem & {
            product: {
              id: string;
              name: string;
              price: number;
              managerProfileId: string;
            };
          },
        ) => ({
          id: item.id,
          productId: item.productId,
          productName: item.product?.name ?? item.productName ?? '',
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          subtotal: Number(item.subtotal),
          managerProfileId: item.managerProfileId ?? undefined,
          companyName: item.companyName ?? undefined,
          companySlug: item.companySlug ?? undefined,
        }),
      ),
      history: order.history ?? [],
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
