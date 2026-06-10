// cart.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import {
  AppEventsService,
  OrdersRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';

@WebSocketGateway({
  namespace: '/cart',
  cors: { origin: process.env['FRONTEND_URL'], credentials: true },
  transports: ['websocket', 'polling'],
})
export class CartGateway extends baseGateway.BaseGateway {
  constructor(appEvents: AppEventsService) {
    super(
      {
        namespace: '/cart',
        verboseLogging: process.env['NODE_ENV'] === 'development',
        // Le panier existe pour les visiteurs anonymes aussi
        allowUnauthenticated: true,
      },
      appEvents,
    );
  }

  // ── AppEvents handler ──────────────────────────────────────────────────────

  protected override onOrderEvent(event: OrdersRealtimeEvent): void {
    switch (event.type) {
      case 'order:created': {
        const { clientId, order } = event;
        const managerProfileId = event.order.id;

        this.emitWithRouting(
          'order:created',
          {
            orderId: order.id,
            orderNumber: order.orderNumber,
            totalAmount: order.totalAmount,
            status: order.orderStatus,
            timestamp: new Date().toISOString(),
          },
          {
            getClientId: () => clientId,
            getManagerId: () => managerProfileId ?? null,
            getEntityId: () => order.id,
            getEntityType: () => 'orders:order',
            additionalRooms: ['orders:live'],
            // Ne pas diffuser en public — info privée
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

  // ── Emit helpers (appelés par CartService) ─────────────────────────────────

  emitCartUpdated(cart: unknown, userId: string): void {
    this.emitToUser(userId, 'cart:updated', {
      cart,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  emitCartCleared(userId: string): void {
    this.emitToUser(userId, 'cart:cleared', {
      userId,
      itemCount: 0,
      timestamp: new Date().toISOString(),
    });
  }

  emitCartConverted(cart: unknown, userId: string, order: unknown): void {
    this.emitToUser(userId, 'cart:converted', {
      cart,
      order,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  emitItemUnavailable(userId: string, productId: string): void {
    this.emitToUser(userId, 'cart:item_unavailable', {
      productId,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  emitPriceChanged(userId: string, productId: string): void {
    this.emitToUser(userId, 'cart:price_changed', {
      productId,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  emitStockChanged(userId: string, productId: string): void {
    this.emitToUser(userId, 'cart:stock_changed', {
      productId,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  emitCartExpired(userId: string): void {
    this.emitToUser(userId, 'cart:expired', {
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  // ── Message handlers ───────────────────────────────────────────────────────

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', { timestamp: new Date().toISOString() });
  }

  /** Lecture publique — pas besoin d'auth pour demander un refresh */
  @SubscribeMessage('cart:refresh')
  async handleRefresh(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<void> {
    const user = this.getUserFromSocket(client);
    if (user?.id) {
      client.emit('cart:needs_refresh', {
        timestamp: new Date().toISOString(),
      });
    }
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
  }
}
