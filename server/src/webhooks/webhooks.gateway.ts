import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '../common/guards/ws-jwt.guard';

// Événements de webhook
export enum WebhookEventType {
  PAYMENT_SUCCEEDED = 'payment.succeeded',
  PAYMENT_FAILED = 'payment.failed',
  PAYMENT_REFUNDED = 'payment.refunded',
  PAYMENT_DISPUTE = 'payment.dispute',
  ORDER_CREATED = 'order.created',
  ORDER_UPDATED = 'order.updated',
  ORDER_CANCELLED = 'order.cancelled',
  PRODUCT_LOW_STOCK = 'product.low_stock',
  PRODUCT_OUT_OF_STOCK = 'product.out_of_stock',
}

export interface WebhookEvent {
  id: string;
  type: WebhookEventType;
  provider: 'stripe' | 'orange' | 'paypal' | 'system';
  timestamp: Date;
  payload: Record<string, unknown>;
  signature?: string;
}

@WebSocketGateway({
  namespace: '/webhooks',
})
@UseGuards(WsJwtGuard)
export class WebhooksGateway {
  constructor() {}

  private readonly logger = new Logger(WebhooksGateway.name);

  @WebSocketServer()
  server!: Server;

  /**
   * Émettre un événement webhook à tous les clients connectés
   */
  emitWebhookEvent(event: WebhookEvent): void {
    this.server.emit('webhookEvent', event);
    this.logger.log(`Webhook event emitted: ${event.type} (${event.provider})`);
  }

  /**
   * Émettre un événement à une room spécifique (par userId)
   */
  emitToUser(userId: string, event: WebhookEvent): void {
    this.server.to(`user:${userId}`).emit('webhookEvent', event);
    this.logger.log(`Webhook event sent to user ${userId}: ${event.type}`);
  }

  /**
   * Émettre un événement à une room spécifique (par orderId)
   */
  emitToOrder(orderId: string, event: WebhookEvent): void {
    this.server.to(`order:${orderId}`).emit('webhookEvent', event);
    this.logger.log(`Webhook event sent to order ${orderId}: ${event.type}`);
  }

  /**
   * Client s'abonne aux événements d'une commande
   */
  @SubscribeMessage('subscribeToOrder')
  handleSubscribeToOrder(
    @MessageBody() orderId: string,
    @ConnectedSocket() client: Socket,
  ): void {
    void client.join(`order:${orderId}`);
    this.logger.log(`Client subscribed to order: ${orderId}`);
  }

  /**
   * Client s'abonne aux événements utilisateur
   */
  @SubscribeMessage('subscribeToUser')
  handleSubscribeToUser(
    @MessageBody() userId: string,
    @ConnectedSocket() client: Socket,
  ): void {
    void client.join(`user:${userId}`);
    this.logger.log(`Client subscribed to user: ${userId}`);
  }

  /**
   * Client se désabonne
   */
  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(
    @MessageBody() room: string,
    @ConnectedSocket() client: Socket,
  ): void {
    void client.leave(room);
    this.logger.log(`Client left room: ${room}`);
  }

  /**
   * Broadcast un événement système
   */
  @SubscribeMessage('broadcastSystemEvent')
  handleBroadcastEvent(@MessageBody() event: WebhookEvent): void {
    this.emitWebhookEvent(event);
  }
}
