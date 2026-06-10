// orders.gateway.ts
import { UseGuards } from '@nestjs/common';
import {
  SubscribeMessage,
  WebSocketGateway,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import {
  AppEventsService,
  OrdersRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole, OrderStatus } from '@prisma/client';
import { OrdersService } from './orders.service';

function extractManagerProfileIdFromOrder(order: {
  items?: Array<{
    managerProfileId?: string | null;
    product?: { managerProfileId?: string } | null;
  }>;
}): string {
  if (order.items?.length) {
    const first = order.items[0];
    return (
      first.managerProfileId ?? first.product?.managerProfileId ?? 'unknown'
    );
  }
  return 'unknown';
}

@WebSocketGateway({
  namespace: '/orders',
  cors: { origin: process.env.FRONTEND_URL ?? '*', credentials: true },
  transports: ['websocket', 'polling'],
})
export class OrdersGateway extends baseGateway.BaseGateway {
  constructor(
    private readonly ordersService: OrdersService,
    appEvents: AppEventsService,
  ) {
    super(
      {
        namespace: '/orders',
        verboseLogging: process.env.NODE_ENV === 'development',
        // Connexion autorisée à tous — les events sensibles sont filtrés
        // par room (user:id, manager:id) et ne sortent pas en public
        allowUnauthenticated: true,
      },
      appEvents,
    );
  }

  // ── AppEvents handler ──────────────────────────────────────────────────────

  protected override onOrderEvent(event: OrdersRealtimeEvent): void {
    switch (event.type) {
      case 'order:created': {
        const { clientId, order, triggeredBy } = event;
        const managerProfileId = extractManagerProfileIdFromOrder(order);
        this.emitWithRouting(
          'order:created',
          {
            order: {
              id: order.id,
              orderNumber: order.orderNumber,
              totalAmount: order.totalAmount,
              orderStatus: order.orderStatus,
              paymentStatus: order.paymentStatus,
              createdAt: order.createdAt,
              itemsCount: order.items?.length || 0,
            },
            triggeredBy,
            timestamp: new Date().toISOString(),
          },
          {
            getClientId: () => clientId,
            getManagerId: () => managerProfileId,
            getEntityId: () => order.id,
            getEntityType: () => 'orders:order',
            additionalRooms: ['orders:live'],
            // Ne pas diffuser en room 'public' — données privées
            skipAdmins: false,
          },
        );
        break;
      }

      case 'order:status_changed': {
        const {
          orderId,
          orderNumber,
          oldStatus,
          newStatus,
          clientId,
          managerProfileId,
          triggeredBy,
        } = event;
        this.emitWithRouting(
          'order:status_changed',
          {
            orderId,
            orderNumber,
            oldStatus,
            newStatus,
            triggeredBy,
            timestamp: new Date().toISOString(),
          },
          {
            getClientId: () => clientId,
            getManagerId: () => managerProfileId,
            getEntityId: () => orderId,
            getEntityType: () => 'orders:order',
            additionalRooms: ['orders:live'],
          },
        );
        break;
      }

      case 'order:payment_updated': {
        const {
          orderId,
          orderNumber,
          paymentStatus,
          clientId,
          managerProfileId,
          triggeredBy,
        } = event;
        this.emitWithRouting(
          'order:payment_updated',
          {
            orderId,
            orderNumber,
            paymentStatus,
            triggeredBy,
            timestamp: new Date().toISOString(),
          },
          {
            getClientId: () => clientId,
            getManagerId: () => managerProfileId,
            getEntityId: () => orderId,
            getEntityType: () => 'orders:order',
            additionalRooms: ['orders:live'],
          },
        );
        break;
      }

      case 'order:cancelled': {
        const {
          orderId,
          orderNumber,
          clientId,
          managerProfileId,
          reason,
          triggeredBy,
        } = event;
        this.emitWithRouting(
          'order:cancelled',
          {
            orderId,
            orderNumber,
            reason: reason || 'Aucune raison fournie',
            cancelledAt: new Date().toISOString(),
            triggeredBy,
          },
          {
            getClientId: () => clientId,
            getManagerId: () => managerProfileId,
            getEntityId: () => orderId,
            getEntityType: () => 'orders:order',
            additionalRooms: ['orders:live'],
          },
        );
        break;
      }

      default: {
        const _exhaustiveCheck: never = event;
        this.logger.warn(
          `Unhandled order event: ${(_exhaustiveCheck as any).type}`,
        );
      }
    }
  }

  // ── Message handlers — authentifiés requis ────────────────────────────────

  @SubscribeMessage('orders:subscribe')
  @UseGuards(WsJwtGuard, RolesGuard)
  @Roles(UserRole.CLIENT, UserRole.MANAGER, UserRole.ADMIN)
  async handleSubscribe(
    @MessageBody()
    data: { orderId?: string; type?: 'order' | 'client' | 'manager' },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; message?: string }> {
    const user = this.getRequiredUser(client);
    const currentUser = this.buildCurrentUser(user);

    if (data.orderId) {
      const order = await this.ordersService.findOne(data.orderId, currentUser);
      if (!order) {
        this.emitError(client, 'Commande non trouvée', 'ORDER_NOT_FOUND');
        return { success: false };
      }

      const hasAccess =
        user.role === UserRole.ADMIN ||
        (user.role === UserRole.MANAGER &&
          user.managerProfileId === order.managerProfileId) ||
        (user.role === UserRole.CLIENT && order.clientId === user.id);

      if (!hasAccess) {
        this.emitError(client, 'Accès non autorisé', 'FORBIDDEN');
        return { success: false };
      }

      await client.join(`orders:order:${data.orderId}`);
      client.emit('orders:subscribed', {
        orderId: data.orderId,
        timestamp: new Date().toISOString(),
      });
      return { success: true };
    }

    if (data.type === 'client' && user.role === UserRole.CLIENT) {
      await client.join(`orders:client:${user.id}`);
      client.emit('orders:subscribed', {
        type: 'client',
        timestamp: new Date().toISOString(),
      });
      return { success: true };
    }

    if (data.type === 'manager' && user.managerProfileId) {
      await client.join(`orders:manager:${user.managerProfileId}`);
      client.emit('orders:subscribed', {
        type: 'manager',
        timestamp: new Date().toISOString(),
      });
      return { success: true };
    }

    return { success: false, message: 'Invalid subscription parameters' };
  }

  @SubscribeMessage('orders:unsubscribe')
  async handleUnsubscribe(
    @MessageBody() data: { orderId?: string; type?: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean }> {
    if (data.orderId) await client.leave(`orders:order:${data.orderId}`);
    if (data.type === 'client') {
      const user = this.getUserFromSocket(client);
      if (user) await client.leave(`orders:client:${user.id}`);
    }
    if (data.type === 'manager') {
      const user = this.getUserFromSocket(client);
      if (user?.managerProfileId)
        await client.leave(`orders:manager:${user.managerProfileId}`);
    }
    return { success: true };
  }

  @SubscribeMessage('orders:getMyOrders')
  @UseGuards(WsJwtGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  async handleGetMyOrders(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
    @MessageBody() data?: { page?: number; limit?: number },
  ) {
    const user = this.getRequiredUser(client);
    const currentUser = this.buildCurrentUser(user);
    const result = await this.ordersService.findAll(
      { page: data?.page, limit: data?.limit },
      currentUser,
    );
    client.emit('orders:my_orders', {
      orders: result.data,
      timestamp: new Date().toISOString(),
    });
    return result;
  }

  @SubscribeMessage('orders:getManagerOrders')
  @UseGuards(WsJwtGuard, RolesGuard)
  @Roles(UserRole.MANAGER)
  async handleGetManagerOrders(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
    @MessageBody()
    data: { page?: number; limit?: number; status?: OrderStatus },
  ) {
    const user = this.getRequiredUser(client);
    if (!user.managerProfileId) {
      this.emitError(
        client,
        'Profil manager non trouvé',
        'MANAGER_PROFILE_NOT_FOUND',
      );
      return null;
    }
    const currentUser = this.buildCurrentUser(user);
    const result = await this.ordersService.findAll(
      { page: data?.page, limit: data?.limit, status: data?.status },
      currentUser,
    );
    client.emit('orders:manager_orders', {
      orders: result.data,
      timestamp: new Date().toISOString(),
    });
    return result;
  }

  @SubscribeMessage('orders:getOrder')
  @UseGuards(WsJwtGuard)
  async handleGetOrder(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    const currentUser = this.buildCurrentUser(user);
    try {
      return await this.ordersService.findOne(data.orderId, currentUser);
    } catch {
      this.emitError(client, 'Commande non trouvée', 'ORDER_NOT_FOUND');
      return null;
    }
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', { timestamp: new Date().toISOString() });
  }

  // ── sendInitialData ────────────────────────────────────────────────────────

  protected override async sendInitialData(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'] | null,
  ): Promise<void> {
    socket.emit('connected', {
      namespace: this.config.namespace,
      userId: user?.id ?? null,
      role: user?.role ?? null,
      authenticated: !!user,
      timestamp: new Date().toISOString(),
    });

    if (!user) return;

    const currentUser = this.buildCurrentUser(user);

    if (user.role === UserRole.CLIENT) {
      await socket.join(`orders:client:${user.id}`);
      const recentOrders = await this.ordersService.findAll(
        { limit: 5 },
        currentUser,
      );
      if (recentOrders.data?.length) {
        socket.emit('orders:recent', {
          orders: recentOrders.data,
          timestamp: new Date().toISOString(),
        });
      }
    }

    if (user.role === UserRole.MANAGER && user.managerProfileId) {
      await socket.join(`orders:manager:${user.managerProfileId}`);
    }

    if (user.role === UserRole.ADMIN) {
      await socket.join('orders:admin');
      await socket.join('orders:live');
    }
  }
}
