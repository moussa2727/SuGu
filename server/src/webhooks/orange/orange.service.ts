import { Injectable, Logger, ConflictException } from '@nestjs/common';
import { WebhooksGateway, WebhookEventType } from '../webhooks.gateway';
import { RedisService } from '../../cache/redis.service';
import { QueueService } from '../../queue/queue.service';

interface WebhookProcessingResult {
  alreadyProcessed: boolean;
}

@Injectable()
export class OrangeService {
  private readonly logger = new Logger(OrangeService.name);
  private readonly CACHE_TTL_SECONDS = 86400; // 24 hours
  private readonly PROCESSING_TIMEOUT_MS = 30000; // 30 seconds

  constructor(
    private readonly webhooksGateway: WebhooksGateway,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
  ) {}

  /**
   * Handle Orange Money payment notification with idempotency and async processing
   */
  async handlePaymentNotification(
    payload: Record<string, unknown>,
    eventId: string,
    correlationId: string,
  ): Promise<WebhookProcessingResult> {
    const startTime = Date.now();

    // 1. Idempotency check - prevent duplicate processing
    const cacheKey = `orange:webhook:${eventId}`;
    const isProcessed = await this.redisService.get<boolean>(cacheKey);

    if (isProcessed) {
      this.logger.warn({
        message: `Orange webhook ${eventId} already processed, skipping`,
        correlationId,
        eventId,
      });
      return { alreadyProcessed: true };
    }

    // 2. Lock to prevent concurrent processing of same event
    const lockKey = `orange:lock:${eventId}`;
    const lockAcquired = await this.acquireLock(
      lockKey,
      this.PROCESSING_TIMEOUT_MS,
    );

    if (!lockAcquired) {
      this.logger.warn({
        message: `Failed to acquire lock for webhook ${eventId}, might be processing concurrently`,
        correlationId,
        eventId,
      });
      throw new ConflictException('Webhook is being processed concurrently');
    }

    try {
      // 3. Extract and validate data from payload
      const transactionId = payload.transactionId as string;
      const orderId = payload.orderId as string;
      const userId = payload.userId as string;
      const status = this.normalizeStatus(payload.status as string);
      const amount = payload.amount as number;
      const currency = payload.currency as string;
      const paymentMethod = (payload.paymentMethod as string) || 'ORANGE_MONEY';
      const merchantId = payload.merchantId as string;
      const phoneNumber = payload.phoneNumber as string;
      const metadata = (payload.metadata as Record<string, unknown>) || {};

      // 4. Validate required data
      if (!transactionId && !orderId) {
        this.logger.error({
          message: 'Missing transaction identifier in webhook payload',
          correlationId,
          payload,
        });
        throw new Error('Missing transactionId or orderId in payload');
      }

      this.logger.log({
        message: 'Processing Orange Money webhook',
        correlationId,
        eventId,
        transactionId,
        orderId,
        status,
        amount,
        currency,
      });

      // 5. Determine webhook event type based on status
      let eventType: WebhookEventType;
      let success = false;

      switch (status) {
        case 'SUCCESS':
        case 'COMPLETED':
        case 'PAID':
          eventType = WebhookEventType.PAYMENT_SUCCEEDED;
          success = true;
          break;
        case 'FAILED':
        case 'DECLINED':
        case 'CANCELLED':
          eventType = WebhookEventType.PAYMENT_FAILED;
          break;
        case 'REFUNDED':
          eventType = WebhookEventType.PAYMENT_REFUNDED;
          break;
        case 'DISPUTED':
          eventType = WebhookEventType.PAYMENT_DISPUTE;
          break;
        default:
          this.logger.warn({
            message: `Unknown status: ${status}, defaulting to PAYMENT_FAILED`,
            correlationId,
            status,
          });
          eventType = WebhookEventType.PAYMENT_FAILED;
      }

      // 6. Add to queue for async processing (prevents blocking the webhook response)
      await this.queueService.addCriticalJob(
        {
          type: 'WEBHOOK_PROCESSING',
          provider: 'orange',
          eventType,
          eventId,
          correlationId,
          payload: {
            transactionId,
            orderId,
            userId,
            status,
            amount,
            currency,
            paymentMethod,
            merchantId,
            phoneNumber,
            metadata,
            rawPayload: payload,
          },
          success,
        },
        2, // priority (higher than default)
      );

      // 7. Create webhook event for real-time notifications
      const event = {
        id: eventId,
        type: eventType,
        provider: 'orange' as const,
        timestamp: new Date(),
        payload: {
          transactionId,
          orderId,
          userId,
          status,
          amount,
          currency,
          paymentMethod,
          phoneNumber,
        },
      };

      // 8. Emit real-time events to connected clients
      if (orderId) {
        this.webhooksGateway.emitToOrder(orderId, event);
        this.logger.debug(`Event emitted to order ${orderId}`, {
          correlationId,
        });
      }

      if (userId) {
        this.webhooksGateway.emitToUser(userId, event);
        this.logger.debug(`Event emitted to user ${userId}`, { correlationId });
      }

      // Broadcast to all connected admin clients
      this.webhooksGateway.emitWebhookEvent(event);

      // 9. Mark as processed in cache (idempotency)
      await this.redisService.set(cacheKey, true, this.CACHE_TTL_SECONDS);

      const duration = Date.now() - startTime;
      this.logger.log({
        message: `Orange webhook ${eventId} processed successfully`,
        correlationId,
        eventId,
        duration,
        eventType,
      });

      return { alreadyProcessed: false };
    } catch (error) {
      this.logger.error({
        message: `Failed to process Orange webhook: ${(error as Error).message}`,
        correlationId,
        eventId,
        error: (error as Error).stack,
      });
      throw error;
    } finally {
      // Release lock
      await this.releaseLock(lockKey);
    }
  }

  /**
   * Process refund notification from Orange Money
   */
  async handleRefundNotification(
    payload: Record<string, unknown>,
    eventId: string,
    correlationId: string,
  ): Promise<void> {
    this.logger.log({
      message: 'Processing Orange Money refund notification',
      correlationId,
      eventId,
    });

    const orderId = payload.orderId as string;
    const userId = payload.userId as string;
    const refundAmount = payload.refundAmount as number;
    const refundReason = payload.refundReason as string;

    const event = {
      id: eventId,
      type: WebhookEventType.PAYMENT_REFUNDED,
      provider: 'orange' as const,
      timestamp: new Date(),
      payload: {
        orderId,
        userId,
        refundAmount,
        refundReason,
        ...payload,
      },
    };

    if (orderId) {
      this.webhooksGateway.emitToOrder(orderId, event);
    }
    if (userId) {
      this.webhooksGateway.emitToUser(userId, event);
    }
    this.webhooksGateway.emitWebhookEvent(event);

    // Add to queue for database update
    await this.queueService.addCriticalJob({
      type: 'REFUND_PROCESSING',
      provider: 'orange',
      eventId,
      correlationId,
      orderId,
      userId,
      refundAmount,
      refundReason,
    });
  }

  /**
   * Normalize status string from Orange Money API
   */
  private normalizeStatus(status: string): string {
    if (!status) return 'UNKNOWN';
    return status.toUpperCase().trim();
  }

  /**
   * Acquire distributed lock for idempotent processing
   */
  private async acquireLock(key: string, ttlMs: number): Promise<boolean> {
    try {
      // Check if lock already exists (NX behavior)
      const exists = await this.redisService.exists(key);
      if (exists) {
        return false;
      }

      // Set lock with TTL
      await this.redisService.set(
        key,
        Date.now().toString(),
        Math.ceil(ttlMs / 1000),
      );
      return true;
    } catch (error) {
      this.logger.error(`Failed to acquire lock: ${(error as Error).message}`);
      return false;
    }
  }

  /**
   * Release distributed lock
   */
  private async releaseLock(key: string): Promise<void> {
    try {
      await this.redisService.del(key);
    } catch (error) {
      this.logger.error(`Failed to release lock: ${(error as Error).message}`);
    }
  }
}
