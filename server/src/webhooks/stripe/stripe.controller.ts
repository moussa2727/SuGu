/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import {
  Controller,
  Post,
  Headers,
  Logger,
  UnauthorizedException,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import Stripe from 'stripe';
import { StripeService } from './stripe.service';

// Type for Stripe event object
interface StripeEvent {
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}

@ApiTags('Webhooks - Stripe')
@Controller('webhooks/stripe')
export class StripeController {
  private readonly logger = new Logger(StripeController.name);
  private readonly stripe: any; // Stripe type issues - using any as workaround
  private readonly webhookSecret: string;

  constructor(
    private readonly stripeService: StripeService,
    private readonly configService: ConfigService,
  ) {
    const apiKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    this.webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
      '',
    );

    if (apiKey) {
      this.stripe = new Stripe(apiKey, {
        apiVersion: '2026-03-25.dahlia',
      });
    }
  }

  /**
   * Verify Stripe webhook signature
   */
  private verifySignature(
    payload: string | Buffer,
    signature: string,
  ): StripeEvent {
    if (!this.webhookSecret) {
      this.logger.warn('STRIPE_WEBHOOK_SECRET not configured');
      throw new UnauthorizedException('Webhook secret not configured');
    }

    try {
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        this.webhookSecret,
      ) as StripeEvent;

      return event;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Signature verification failed: ${errorMessage}`);
      throw new UnauthorizedException('Invalid signature');
    }
  }

  /**
   * Get raw body from request
   */
  private getRawBody(request: Request): Buffer | string {
    const rawBody = (request as Request & { rawBody?: Buffer }).rawBody;
    if (rawBody) {
      return rawBody;
    }
    return JSON.stringify(request.body);
  }

  @Post('payment-succeeded')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stripe payment succeeded webhook' })
  @ApiResponse({ status: 200, description: 'Webhook received successfully' })
  @ApiResponse({ status: 401, description: 'Invalid signature' })
  async handlePaymentSucceeded(
    @Req() request: Request,
    @Headers('stripe-signature') signature?: string,
  ): Promise<{ received: boolean }> {
    this.logger.log('Received Stripe payment succeeded webhook');

    if (!signature) {
      this.logger.error('No Stripe signature provided');
      throw new UnauthorizedException('Stripe signature required');
    }

    const rawBody = this.getRawBody(request);
    const event = this.verifySignature(rawBody, signature);

    this.logger.log(`Webhook verified: ${event.type}`);

    const eventData = event.data.object;
    await this.stripeService.handlePaymentSucceeded(eventData);

    return { received: true };
  }

  @Post('payment-failed')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stripe payment failed webhook' })
  @ApiResponse({ status: 200, description: 'Webhook received successfully' })
  @ApiResponse({ status: 401, description: 'Invalid signature' })
  handlePaymentFailed(
    @Req() request: Request,
    @Headers('stripe-signature') signature?: string,
  ): { received: boolean } {
    this.logger.log('Received Stripe payment failed webhook');

    if (!signature) {
      this.logger.error('No Stripe signature provided');
      throw new UnauthorizedException('Stripe signature required');
    }

    const rawBody = this.getRawBody(request);
    const event = this.verifySignature(rawBody, signature);

    this.logger.log(`Webhook verified: ${event.type}`);

    const eventData = event.data.object;
    void this.stripeService.handlePaymentFailed(eventData);

    return { received: true };
  }

  @Post('refund')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stripe refund webhook' })
  @ApiResponse({ status: 200, description: 'Webhook received successfully' })
  @ApiResponse({ status: 401, description: 'Invalid signature' })
  handleRefund(
    @Req() request: Request,
    @Headers('stripe-signature') signature?: string,
  ): { received: boolean } {
    this.logger.log('Received Stripe refund webhook');

    if (!signature) {
      this.logger.error('No Stripe signature provided');
      throw new UnauthorizedException('Stripe signature required');
    }

    const rawBody = this.getRawBody(request);
    const event = this.verifySignature(rawBody, signature);

    this.logger.log(`Webhook verified: ${event.type}`);

    const eventData = event.data.object;
    this.stripeService.handleRefund(eventData);

    return { received: true };
  }
}
