import {
  Controller,
  Post,
  Headers,
  Logger,
  UnauthorizedException,
  Req,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { createHmac, timingSafeEqual } from 'crypto';
import { OrangeService } from './orange.service';

@ApiTags('Webhooks - Orange Money')
@Controller('webhooks/orange')
export class OrangeController {
  private readonly logger = new Logger(OrangeController.name);
  private readonly webhookSecret: string;
  private readonly webhookToleranceSeconds: number;

  constructor(
    private readonly orangeService: OrangeService,
    private readonly configService: ConfigService,
  ) {
    this.webhookSecret = this.configService.get<string>(
      'ORANGE_WEBHOOK_SECRET',
      '',
    );
    this.webhookToleranceSeconds = this.configService.get<number>(
      'ORANGE_WEBHOOK_TOLERANCE_SECONDS',
      300, // 5 minutes par défaut
    );
  }

  /**
   * Verify Orange Money webhook signature using HMAC-SHA256 with timing-safe comparison
   */
  private verifySignature(payload: string, signature: string): boolean {
    if (!this.webhookSecret) {
      this.logger.error(
        'ORANGE_WEBHOOK_SECRET is not configured in environment variables',
      );
      throw new UnauthorizedException('Webhook secret not configured');
    }

    if (!signature) {
      this.logger.error('Missing signature header');
      throw new UnauthorizedException('Signature header missing');
    }

    try {
      const expectedSignature = createHmac('sha256', this.webhookSecret)
        .update(payload)
        .digest('hex');

      // Use timing-safe comparison to prevent timing attacks
      const signatureBuffer = Buffer.from(signature);
      const expectedBuffer = Buffer.from(expectedSignature);

      if (signatureBuffer.length !== expectedBuffer.length) {
        this.logger.error(
          `Signature length mismatch: expected ${expectedBuffer.length}, got ${signatureBuffer.length}`,
        );
        return false;
      }

      return timingSafeEqual(signatureBuffer, expectedBuffer);
    } catch (error) {
      this.logger.error(
        `Signature verification error: ${(error as Error).message}`,
      );
      return false;
    }
  }

  /**
   * Verify webhook timestamp to prevent replay attacks
   */
  private verifyTimestamp(timestampHeader?: string): void {
    if (!timestampHeader) {
      this.logger.warn(
        'No timestamp header provided, skipping timestamp verification',
      );
      return;
    }

    const eventTime = new Date(timestampHeader).getTime();
    const now = Date.now();
    const diffSeconds = Math.abs(now - eventTime) / 1000;

    if (diffSeconds > this.webhookToleranceSeconds) {
      this.logger.error(
        `Webhook timestamp too old: ${diffSeconds} seconds > ${this.webhookToleranceSeconds} seconds`,
      );
      throw new UnauthorizedException(
        'Webhook timestamp expired - possible replay attack',
      );
    }

    this.logger.debug(
      `Timestamp verification passed: ${diffSeconds} seconds old`,
    );
  }

  /**
   * Get raw body from request
   */
  private getRawBody(request: Request): string {
    const rawBody = (request as Request & { rawBody?: Buffer }).rawBody;
    if (rawBody) {
      return rawBody.toString();
    }

    // Fallback: stringify the body if rawBody is not available
    this.logger.warn('rawBody not available, falling back to JSON.stringify');
    return JSON.stringify(request.body);
  }

  @Post('payment-notification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Orange Money payment notification webhook',
    description:
      'Receives payment notifications from Orange Money API with signature verification',
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook received and processed successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid webhook payload' })
  @ApiResponse({ status: 401, description: 'Invalid or missing signature' })
  @ApiResponse({
    status: 409,
    description: 'Duplicate webhook already processed',
  })
  async handlePaymentNotification(
    @Req() request: Request,
    @Headers('x-orange-signature') signature?: string,
    @Headers('x-orange-timestamp') timestamp?: string,
    @Headers('x-orange-event-id') eventId?: string,
    @Headers('x-oracle-request-id') requestId?: string,
  ): Promise<{ received: boolean; eventId?: string; message?: string }> {
    const startTime = Date.now();
    const correlationId = requestId || this.generateCorrelationId();

    this.logger.log({
      message: 'Received Orange Money payment notification',
      correlationId,
      eventId,
      signature: signature ? `${signature.substring(0, 8)}...` : undefined,
      timestamp,
    });

    try {
      // 1. Validate required headers
      if (!signature) {
        this.logger.error('No Orange signature provided', { correlationId });
        throw new UnauthorizedException('Orange signature required');
      }

      // 2. Get raw body for signature verification
      const rawBody = this.getRawBody(request);

      if (!rawBody || rawBody === '{}') {
        this.logger.error('Empty webhook payload', { correlationId });
        throw new BadRequestException('Empty webhook payload');
      }

      // 3. Verify timestamp (anti-replay)
      this.verifyTimestamp(timestamp);

      // 4. Verify signature
      const isValid = this.verifySignature(rawBody, signature);

      if (!isValid) {
        this.logger.error('Orange signature verification failed', {
          correlationId,
        });
        throw new UnauthorizedException('Invalid signature - webhook rejected');
      }

      // 5. Parse and validate payload
      let payload: Record<string, unknown>;
      try {
        payload = JSON.parse(rawBody) as Record<string, unknown>;
      } catch (error) {
        this.logger.error('Failed to parse webhook payload as JSON', {
          correlationId,
          error: (error as Error).message,
        });
        throw new BadRequestException('Invalid JSON payload');
      }

      // 6. Validate required fields in payload
      if (!payload.transactionId && !payload.orderId && !payload.paymentId) {
        this.logger.warn('Payload missing transaction identifier', {
          correlationId,
          payload,
        });
      }

      this.logger.log({
        message: 'Orange Money webhook verified successfully',
        correlationId,
        eventId: eventId || payload.eventId,
        transactionId: payload.transactionId,
        orderId: payload.orderId,
        status: payload.status,
      });

      // 7. Process webhook asynchronously with idempotency
      const result = await this.orangeService.handlePaymentNotification(
        payload,
        eventId || (payload.eventId as string) || this.generateEventId(),
        correlationId,
      );

      const duration = Date.now() - startTime;
      this.logger.log({
        message: 'Orange Money webhook processed',
        correlationId,
        duration,
        alreadyProcessed: result.alreadyProcessed,
      });

      return {
        received: true,
        eventId: eventId || (payload.eventId as string),
        message: result.alreadyProcessed
          ? 'Webhook already processed (idempotent)'
          : 'Webhook processed successfully',
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error({
        message: `Orange Money webhook failed: ${(error as Error).message}`,
        correlationId,
        duration,
        error: (error as Error).stack,
      });
      throw error; // Let NestJS handle the error response
    }
  }

  /**
   * Health check endpoint for Orange Money
   */
  @Post('health')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Health check endpoint for Orange Money webhook' })
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    this.logger.debug('Orange Money webhook health check');
    await new Promise((resolve) => setTimeout(resolve, 100));
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  private generateCorrelationId(): string {
    return `orange_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }
}
