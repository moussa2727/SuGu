import { Injectable, Logger } from '@nestjs/common';
import { WebhooksGateway, WebhookEventType } from '../webhooks.gateway';
import { RedisService } from '../../cache/redis.service';
import { QueueService } from '../../queue/queue.service';

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);

  constructor(
    private readonly webhooksGateway: WebhooksGateway,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
  ) {}

  /**
   * Handle Stripe payment succeeded webhook
   */
  async handlePaymentSucceeded(
    payload: Record<string, unknown>,
  ): Promise<void> {
    this.logger.log('Stripe payment succeeded received');

    const orderId = payload.orderId as string;
    const userId = payload.userId as string;

    // Vérifier le cache pour éviter les doublons
    const cacheKey = `webhook:stripe:${payload.id as string}`;
    const isProcessed = await this.redisService.get<boolean>(cacheKey);

    if (isProcessed) {
      this.logger.warn(`Webhook ${payload.id as string} déjà traité`);
      return;
    }

    // Marquer comme traité immédiatement pour éviter les doublons
    await this.redisService.set(cacheKey, true, 86400); // 24h

    const event = {
      id: this.generateEventId(),
      type: WebhookEventType.PAYMENT_SUCCEEDED,
      provider: 'stripe' as const,
      timestamp: new Date(),
      payload,
    };

    // Mettre en queue le traitement asynchrone
    await this.queueService.addCriticalJob(
      {
        type: 'WEBHOOK_PROCESSING',
        provider: 'stripe',
        eventType: 'PAYMENT_SUCCEEDED',
        payload,
        orderId,
        userId,
      },
      1,
    );

    // Marquer comme traité dans le cache (24h)
    await this.redisService.set(cacheKey, true, 86400);

    // Emit temps réel pour les clients connectés
    if (orderId) {
      this.webhooksGateway.emitToOrder(orderId, event);
    }
    if (userId) {
      this.webhooksGateway.emitToUser(userId, event);
    }

    // Also broadcast to all
    this.webhooksGateway.emitWebhookEvent(event);
  }

  /**
   * Handle Stripe payment failed webhook avec cache
   */
  async handlePaymentFailed(payload: Record<string, unknown>): Promise<void> {
    this.logger.log('Stripe payment failed received');

    const cacheKey = `webhook:stripe:${payload.id as string}`;
    const isProcessed = await this.redisService.get<boolean>(cacheKey);

    if (isProcessed) {
      this.logger.warn(`Webhook ${payload.id as string} déjà traité`);
      return;
    }

    // Marquer comme traité immédiatement
    await this.redisService.set(cacheKey, true, 86400); // 24h

    const orderId = payload.orderId as string;
    const userId = payload.userId as string;

    const event = {
      id: this.generateEventId(),
      type: WebhookEventType.PAYMENT_FAILED,
      provider: 'stripe' as const,
      timestamp: new Date(),
      payload,
    };

    if (orderId) {
      this.webhooksGateway.emitToOrder(orderId, event);
    }
    if (userId) {
      this.webhooksGateway.emitToUser(userId, event);
    }

    this.webhooksGateway.emitWebhookEvent(event);
  }

  /**
   * Handle Stripe refund webhook
   */
  handleRefund(payload: Record<string, unknown>): void {
    this.logger.log('Stripe refund received');

    const orderId = payload.orderId as string;
    const userId = payload.userId as string;

    const event = {
      id: this.generateEventId(),
      type: WebhookEventType.PAYMENT_REFUNDED,
      provider: 'stripe' as const,
      timestamp: new Date(),
      payload,
    };

    if (orderId) {
      this.webhooksGateway.emitToOrder(orderId, event);
    }
    if (userId) {
      this.webhooksGateway.emitToUser(userId, event);
    }

    this.webhooksGateway.emitWebhookEvent(event);
  }

  /**
   * Create a refund (for PaymentProcessor compatibility)
   */
  async createRefund(): Promise<{ id: string }> {
    this.logger.log('Creating refund via StripeService');
    // Stub implementation - in real implementation, this would call Stripe API
    await new Promise((resolve) => setTimeout(resolve, 100));
    return {
      id: `refund_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    };
  }

  private generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}
