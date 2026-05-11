// orders.gateway.ts
// ============================================================================
// ORDERS GATEWAY — étend BaseGateway
// ============================================================================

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
import { OrderQueryDto } from './dto';

// Importer l'interface CurrentUser du service
import type { CurrentUser } from '@/interfaces/current-user.interface';

@UseGuards(WsJwtGuard, RolesGuard)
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
        allowUnauthenticated: false,
      },
      appEvents,
    );
  }

  // ==========================================================================
  // IMPLÉMENTATION DE L'ABSTRACTION - GESTION DES ÉVÉNEMENTS MÉTIER
  // ==========================================================================

  protected override onOrderEvent(event: OrdersRealtimeEvent): void {
    switch (event.type) {
      case 'order:created': {
        const { clientId, order, triggeredBy } = event;
        const managerProfileId = order.managerProfileId;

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
            getManagerId: () => managerProfileId ?? null,
            getEntityId: () => order.id,
            getEntityType: () => 'orders:order',
            additionalRooms: ['orders:live'],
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

        const payload = {
          orderId,
          orderNumber,
          oldStatus,
          newStatus,
          triggeredBy,
          timestamp: new Date().toISOString(),
        };

        this.emitWithRouting('order:status_changed', payload, {
          getClientId: () => clientId,
          getManagerId: () => managerProfileId,
          getEntityId: () => orderId,
          getEntityType: () => 'orders:order',
          additionalRooms: ['orders:live'],
        });

        if (this.config.verboseLogging) {
          this.logger.log(
            `Order ${orderNumber} status changed: ${oldStatus} → ${newStatus}`,
          );
        }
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

        const payload = {
          orderId,
          orderNumber,
          paymentStatus,
          triggeredBy,
          timestamp: new Date().toISOString(),
        };

        this.emitWithRouting('order:payment_updated', payload, {
          getClientId: () => clientId,
          getManagerId: () => managerProfileId,
          getEntityId: () => orderId,
          getEntityType: () => 'orders:order',
          additionalRooms: ['orders:live'],
        });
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

        const payload = {
          orderId,
          orderNumber,
          reason: reason || 'Aucune raison fournie',
          cancelledAt: new Date().toISOString(),
          triggeredBy,
        };

        this.emitWithRouting('order:cancelled', payload, {
          getClientId: () => clientId,
          getManagerId: () => managerProfileId,
          getEntityId: () => orderId,
          getEntityType: () => 'orders:order',
          additionalRooms: ['orders:live'],
        });
        break;
      }

      default: {
        const _exhaustiveCheck: never = event;
        this.logger.warn(
          `Unhandled order event type: ${(_exhaustiveCheck as any).type}`,
        );
      }
    }
  }

  // ==========================================================================
  // MESSAGE HANDLERS (client → server)
  // ==========================================================================

  @SubscribeMessage('orders:subscribe')
  @Roles(UserRole.CLIENT, UserRole.MANAGER, UserRole.ADMIN)
  async handleSubscribe(
    @MessageBody()
    data: { orderId?: string; type?: 'order' | 'client' | 'manager' },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; message?: string }> {
    const user = this.getRequiredUser(client);

    // Construire l'objet CurrentUser complet
    const currentUser: CurrentUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      managerProfileId: user.managerProfileId || '',
      firstName: '',
      lastName: '',
      phone: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      isDeleted: false,
    };

    if (data.orderId) {
      const order = await this.ordersService.findOne(data.orderId, currentUser);
      if (!order) {
        this.emitError(client, 'Commande non trouvée', 'ORDER_NOT_FOUND');
        return { success: false, message: 'Order not found' };
      }

      const hasAccess =
        user.role === UserRole.ADMIN ||
        (user.role === UserRole.MANAGER &&
          user.managerProfileId === order.managerProfileId) ||
        (user.role === UserRole.CLIENT && order.clientId === user.id);

      if (!hasAccess) {
        this.emitError(client, 'Accès non autorisé', 'FORBIDDEN');
        return { success: false, message: 'Access denied' };
      }

      await client.join(`orders:order:${data.orderId}`);
      client.emit('orders:subscribed', {
        orderId: data.orderId,
        timestamp: new Date().toISOString(),
      });

      this.logger.debug(
        `User ${this.maskId(user.id)} subscribed to order ${data.orderId}`,
      );
      return { success: true, message: `Subscribed to order ${data.orderId}` };
    }

    if (data.type === 'client' && user.role === UserRole.CLIENT) {
      await client.join(`orders:client:${user.id}`);
      client.emit('orders:subscribed', {
        type: 'client',
        timestamp: new Date().toISOString(),
      });
      return { success: true, message: 'Subscribed to your orders' };
    }

    if (data.type === 'manager' && user.managerProfileId) {
      await client.join(`orders:manager:${user.managerProfileId}`);
      client.emit('orders:subscribed', {
        type: 'manager',
        timestamp: new Date().toISOString(),
      });
      return { success: true, message: 'Subscribed to manager orders' };
    }

    return { success: false, message: 'Invalid subscription parameters' };
  }

  @SubscribeMessage('orders:unsubscribe')
  async handleUnsubscribe(
    @MessageBody() data: { orderId?: string; type?: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean }> {
    if (data.orderId) {
      await client.leave(`orders:order:${data.orderId}`);
      client.emit('orders:unsubscribed', { orderId: data.orderId });
    }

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
  @Roles(UserRole.CLIENT)
  async handleGetMyOrders(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
    @MessageBody() data?: { page?: number; limit?: number },
  ) {
    const user = this.getRequiredUser(client);

    const currentUser: CurrentUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      managerProfileId: user.managerProfileId || '',
      firstName: '',
      lastName: '',
      phone: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      isDeleted: false,
    };

    const query: OrderQueryDto = { page: data?.page, limit: data?.limit };
    const result = await this.ordersService.findAll(query, currentUser);
    client.emit('orders:my_orders', {
      orders: result.data,
      timestamp: new Date().toISOString(),
    });
    return result;
  }

  @SubscribeMessage('orders:getManagerOrders')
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

    const currentUser: CurrentUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      managerProfileId: user.managerProfileId,
      firstName: '',
      lastName: '',
      phone: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      isDeleted: false,
    };

    const query: OrderQueryDto = {
      page: data?.page,
      limit: data?.limit,
      status: data?.status,
    };
    const result = await this.ordersService.findAll(query, currentUser);
    client.emit('orders:manager_orders', {
      orders: result.data,
      timestamp: new Date().toISOString(),
    });
    return result;
  }

  @SubscribeMessage('orders:getOrder')
  async handleGetOrder(
    @MessageBody() data: { orderId: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);

    const currentUser: CurrentUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      managerProfileId: user.managerProfileId || '',
      firstName: '',
      lastName: '',
      phone: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      isDeleted: false,
    };

    try {
      const order = await this.ordersService.findOne(data.orderId, currentUser);
      return order;
    } catch (error) {
      this.emitError(client, 'Commande non trouvée', 'ORDER_NOT_FOUND');
      return null;
    }
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', { timestamp: new Date().toISOString() });
  }

  // ==========================================================================
  // SURCHARGE DE sendInitialData
  // ==========================================================================

  protected override async sendInitialData(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'] | null,
  ): Promise<void> {
    if (!user) return;

    socket.emit('connected', {
      namespace: this.config.namespace,
      userId: user.id,
      role: user.role,
      timestamp: new Date().toISOString(),
    });

    const currentUser: CurrentUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      managerProfileId: user.managerProfileId || '',
      firstName: '',
      lastName: '',
      phone: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
      isDeleted: false,
    };

    if (user.role === UserRole.CLIENT) {
      await socket.join(`orders:client:${user.id}`);
      const recentOrders = await this.ordersService.findAll(
        { limit: 5 },
        currentUser,
      );
      if (recentOrders.data && recentOrders.data.length > 0) {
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

    this.logger.debug(
      `Initial data sent to ${this.maskId(user.id)} on /orders`,
    );
  }
}
