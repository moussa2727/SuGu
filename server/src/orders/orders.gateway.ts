// ============================================================================
// OrdersGateway — Socket.IO namespace /orders
//
// Room conventions:
//   orders:client:<userId>             → client receives their own order events
//   orders:manager:<managerProfileId>  → manager receives events for their items
//
// Auth: WsJwtGuard validates the JWT on connect; unauthenticated sockets are
// disconnected immediately.
// ============================================================================

import { Logger, UseGuards } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Subscription } from 'rxjs';

import {
  AppEventsService,
  OrdersRealtimeEvent,
} from '@/common/events/app-events.service';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';

// Interface pour le socket avec utilisateur attaché
interface AuthenticatedSocket extends Socket {
  user: {
    id: string;
    role: string;
    profileId: string;
  };
}

@UseGuards(WsJwtGuard)
@WebSocketGateway({
  namespace: '/orders',
  cors: { origin: process.env.FRONTEND_URL ?? '*', credentials: true },
})
export class OrdersGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() private readonly server!: Server;

  private readonly logger = new Logger(OrdersGateway.name);
  private ordersSubscription?: Subscription;

  constructor(private readonly appEvents: AppEventsService) {}

  // ── Lifecycle ────────────────────────────────────────────────────────────────

  afterInit(): void {
    this.ordersSubscription = this.appEvents.orders$.subscribe((event) =>
      this.handleOrderEvent(event),
    );
    this.logger.log('OrdersGateway initialised.');
  }

  handleConnection(client: AuthenticatedSocket): void {
    const user = client.user;
    if (!user) {
      client.disconnect(true);
      return;
    }

    if (user.role === 'CLIENT') {
      void client.join(`orders:client:${user.id}`);
    } else if (user.role === 'MANAGER') {
      void client.join(`orders:manager:${user.profileId}`);
    } else if (user.role === 'ADMIN') {
      void client.join('orders:admin');
    }

    this.logger.debug(`Client connected: ${client.id} (${user.role})`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  // ── Manual room subscription (optional, client-driven) ───────────────────────

  @SubscribeMessage('subscribe:order')
  handleSubscribeOrder(client: Socket, orderId: string): void {
    void client.join(`orders:order:${orderId}`);
  }

  // ── Internal event dispatcher ─────────────────────────────────────────────────

  private handleOrderEvent(event: OrdersRealtimeEvent): void {
    switch (event.type) {
      case 'order:created':
        this.server
          .to(`orders:client:${event.clientId}`)
          .to(`orders:manager:${event.managerProfileId}`)
          .to('orders:admin')
          .emit('order:created', event.order);
        break;

      case 'order:status_changed':
        this.server
          .to(`orders:client:${event.clientId}`)
          .to(`orders:manager:${event.managerProfileId}`)
          .to('orders:admin')
          .emit('order:status_changed', {
            orderId: event.orderId,
            oldStatus: event.oldStatus,
            newStatus: event.newStatus,
          });
        break;

      case 'order:payment_updated':
        this.server
          .to(`orders:client:${event.clientId}`)
          .to(`orders:manager:${event.managerProfileId}`)
          .to('orders:admin')
          .emit('order:payment_updated', {
            orderId: event.orderId,
            paymentStatus: event.paymentStatus,
          });
        break;

      case 'order:cancelled':
        this.server
          .to(`orders:client:${event.clientId}`)
          .to(`orders:manager:${event.managerProfileId}`)
          .to('orders:admin')
          .emit('order:cancelled', {
            orderId: event.orderId,
            reason: event.reason,
          });
        break;
    }
  }

  // ── Cleanup ───────────────────────────────────────────────────────────────────

  beforeApplicationShutdown(): void {
    this.ordersSubscription?.unsubscribe();
  }
}
