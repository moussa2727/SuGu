import { Injectable, Logger } from '@nestjs/common';
import { WebhooksGateway, WebhookEventType } from '../webhooks.gateway';
import { QueueService } from '../../queue/queue.service';
import { RedisService } from '../../cache/redis.service';

interface WebhookProcessingResult {
  success: boolean;
  eventType: string;
  alreadyProcessed: boolean;
}

@Injectable()
export class PaypalService {
  private readonly logger = new Logger(PaypalService.name);
  private readonly CACHE_TTL_SECONDS = 86400; // 24 hours

  constructor(
    private readonly webhooksGateway: WebhooksGateway,
    private readonly redis: RedisService,
    private readonly queueService: QueueService,
  ) {}

  /**
   * Main webhook handler for all PayPal events
   */
  async handleWebhookEvent(
    payload: Record<string, unknown>,
    transmissionId: string,
    correlationId: string,
  ): Promise<WebhookProcessingResult> {
    const eventType = payload.event_type as string;
    const resource = payload.resource as Record<string, unknown>;
    const resourceId = resource?.id as string;
    const orderId =
      (resource?.custom_id as string) || (payload.orderId as string);
    const customer = resource?.customer as Record<string, unknown> | undefined;
    const userId = (customer?.id as string) || (payload.userId as string);

    // Idempotency check
    const cacheKey = `paypal:webhook:${transmissionId}`;
    const isProcessed = await this.redis.get<boolean>(cacheKey);

    if (isProcessed) {
      this.logger.warn({
        message: `PayPal webhook ${transmissionId} already processed`,
        correlationId,
        transmissionId,
      });
      return { success: true, eventType, alreadyProcessed: true };
    }

    this.logger.log({
      message: 'Processing PayPal webhook',
      correlationId,
      eventType,
      resourceId,
      orderId,
    });

    // Map PayPal event type to our internal event type
    const mappedEvent = this.mapPayPalEvent(eventType);

    if (!mappedEvent) {
      this.logger.warn(`Unhandled PayPal event type: ${eventType}`, {
        correlationId,
      });
      return { success: true, eventType, alreadyProcessed: false };
    }

    // Add to queue for async processing
    await this.queueService.addCriticalJob(
      {
        type: 'WEBHOOK_PROCESSING',
        provider: 'paypal',
        eventType: mappedEvent.type,
        eventId: transmissionId,
        correlationId,
        payload: {
          resourceId,
          orderId,
          userId,
          status: resource?.status,
          paymentMethod: 'PAYPAL',
          transactionId: resource?.id,
          rawPayload: payload,
        },
      },
      1, // High priority
    );

    // Create webhook event for real-time notifications
    const event = {
      id: transmissionId,
      type: mappedEvent.type,
      provider: 'paypal' as const,
      timestamp: new Date(),
      payload: {
        orderId,
        userId,
        status: resource?.status,
        transactionId: resource?.id,
        eventType: mappedEvent.originalType,
      },
    };

    // Emit real-time events
    if (orderId) {
      this.webhooksGateway.emitToOrder(orderId, event);
    }
    if (userId) {
      this.webhooksGateway.emitToUser(userId, event);
    }
    this.webhooksGateway.emitWebhookEvent(event);

    // Mark as processed
    await this.redis.set(cacheKey, true, this.CACHE_TTL_SECONDS);

    this.logger.log({
      message: 'PayPal webhook queued successfully',
      correlationId,
      eventType: mappedEvent.type,
    });

    return { success: true, eventType, alreadyProcessed: false };
  }

  /**
   * Map PayPal event types to internal webhook events
   */
  private mapPayPalEvent(
    paypalEvent: string,
  ): { type: WebhookEventType; originalType: string } | null {
    const eventMap: Record<string, WebhookEventType> = {
      'PAYMENT.CAPTURE.COMPLETED': WebhookEventType.PAYMENT_SUCCEEDED,
      'PAYMENT.CAPTURE.DENIED': WebhookEventType.PAYMENT_FAILED,
      'PAYMENT.CAPTURE.REFUNDED': WebhookEventType.PAYMENT_REFUNDED,
      'PAYMENT.CAPTURE.REVERSED': WebhookEventType.PAYMENT_REFUNDED,
      'PAYMENT.AUTHORIZATION.VOIDED': WebhookEventType.PAYMENT_FAILED,
      'CHECKOUT.ORDER.APPROVED': WebhookEventType.PAYMENT_SUCCEEDED,
      'CHECKOUT.ORDER.COMPLETED': WebhookEventType.PAYMENT_SUCCEEDED,
      'PAYMENT.SALE.COMPLETED': WebhookEventType.PAYMENT_SUCCEEDED,
      'PAYMENT.SALE.REFUNDED': WebhookEventType.PAYMENT_REFUNDED,
      'CUSTOMER.DISPUTE.CREATED': WebhookEventType.PAYMENT_DISPUTE,
      'CUSTOMER.DISPUTE.RESOLVED': WebhookEventType.PAYMENT_DISPUTE,
    };

    const type = eventMap[paypalEvent];
    if (!type) {
      return null;
    }

    return { type, originalType: paypalEvent };
  }

  /**
   * Legacy method for backward compatibility
   */
  async handlePaymentCapture(payload: Record<string, unknown>): Promise<void> {
    this.logger.log('PayPal payment capture received (legacy)');
    await this.handleWebhookEvent(
      payload,
      this.generateEventId(),
      this.generateCorrelationId(),
    );
  }

  /**
   * Legacy method for backward compatibility
   */
  async handlePaymentDenied(payload: Record<string, unknown>): Promise<void> {
    this.logger.log('PayPal payment denied received (legacy)');
    await this.handleWebhookEvent(
      payload,
      this.generateEventId(),
      this.generateCorrelationId(),
    );
  }

  /**
   * Legacy method for backward compatibility
   */
  async handleRefund(payload: Record<string, unknown>): Promise<void> {
    this.logger.log('PayPal refund received (legacy)');
    await this.handleWebhookEvent(
      payload,
      this.generateEventId(),
      this.generateCorrelationId(),
    );
  }

  /**
   * Create a refund (for PaymentProcessor compatibility)
   */
  async createRefund(
    captureId: string,
  ): Promise<{ id: string; status: string }> {
    this.logger.log(`Creating refund for capture ${captureId}`);

    // In production, this would call PayPal API
    // For now, return a mock response
    await new Promise((resolve) => setTimeout(resolve, 100));

    return {
      id: `refund_${Date.now()}`,
      status: 'COMPLETED',
    };
  }

  private generateEventId(): string {
    return `evt_paypal_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateCorrelationId(): string {
    return `paypal_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }
}
