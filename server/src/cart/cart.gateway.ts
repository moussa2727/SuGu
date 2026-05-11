// cart.gateway.ts
// ============================================================================
// CART GATEWAY — étend BaseGateway
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import {
  AppEventsService,
  OrdersRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';

@WebSocketGateway({
  namespace: '/cart',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtGuard)
export class CartGateway extends baseGateway.BaseGateway {
  constructor(appEvents: AppEventsService) {
    super(
      {
        namespace: '/cart',
        verboseLogging: process.env['NODE_ENV'] === 'development',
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
        const managerProfileId = event.order.managerProfileId;
        if (managerProfileId) {
          this.emitToManager(managerProfileId, 'order:created', {
            orderId: event.order.id,
            orderNumber: event.order.orderNumber,
            totalAmount: event.order.totalAmount,
            managerProfileId,
            timestamp: new Date().toISOString(),
          });
        }

        // Notifier également le client qui a passé la commande
        if (event.clientId) {
          this.emitToUser(event.clientId, 'order:created', {
            orderId: event.order.id,
            orderNumber: event.order.orderNumber,
            totalAmount: event.order.totalAmount,
            status: event.order.orderStatus,
            timestamp: new Date().toISOString(),
          });
        }
        break;
      }

      case 'order:status_changed': {
        // Notifier le manager
        if (event.managerProfileId) {
          this.emitToManager(event.managerProfileId, 'order:status_changed', {
            orderId: event.orderId,
            orderNumber: event.orderNumber,
            oldStatus: event.oldStatus,
            newStatus: event.newStatus,
            timestamp: new Date().toISOString(),
          });
        }

        // Notifier le client
        if (event.clientId) {
          this.emitToUser(event.clientId, 'order:status_changed', {
            orderId: event.orderId,
            orderNumber: event.orderNumber,
            oldStatus: event.oldStatus,
            newStatus: event.newStatus,
            timestamp: new Date().toISOString(),
          });
        }
        break;
      }

      case 'order:payment_updated': {
        // Notifier le manager
        if (event.managerProfileId) {
          this.emitToManager(event.managerProfileId, 'order:payment_updated', {
            orderId: event.orderId,
            orderNumber: event.orderNumber,
            paymentStatus: event.paymentStatus,
            timestamp: new Date().toISOString(),
          });
        }

        // Notifier le client
        if (event.clientId) {
          this.emitToUser(event.clientId, 'order:payment_updated', {
            orderId: event.orderId,
            orderNumber: event.orderNumber,
            paymentStatus: event.paymentStatus,
            timestamp: new Date().toISOString(),
          });
        }
        break;
      }

      case 'order:cancelled': {
        // Notifier le manager
        if (event.managerProfileId) {
          this.emitToManager(event.managerProfileId, 'order:cancelled', {
            orderId: event.orderId,
            orderNumber: event.orderNumber,
            reason: event.reason || 'Annulée',
            timestamp: new Date().toISOString(),
          });
        }

        // Notifier le client
        if (event.clientId) {
          this.emitToUser(event.clientId, 'order:cancelled', {
            orderId: event.orderId,
            orderNumber: event.orderNumber,
            reason: event.reason || 'Votre commande a été annulée',
            timestamp: new Date().toISOString(),
          });
        }
        break;
      }

      default: {
        // Exhaustive type check - garantit que tous les types sont gérés
        const _exhaustiveCheck: never = event;
        this.logger.warn(
          `Unhandled order event type: ${(_exhaustiveCheck as any).type}`,
        );
      }
    }
  }

  // ==========================================================================
  // MÉTHODES D'ÉMISSION (appelées par CartService)
  // ==========================================================================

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

  // ==========================================================================
  // MESSAGE HANDLERS
  // ==========================================================================

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', { timestamp: new Date().toISOString() });
  }

  @SubscribeMessage('cart:refresh')
  async handleRefresh(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<void> {
    const user = this.getUserFromSocket(client);
    if (user && user.id) {
      // Demander au client de recharger son panier via HTTP
      client.emit('cart:needs_refresh', {
        timestamp: new Date().toISOString(),
      });
    }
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
  }
}
