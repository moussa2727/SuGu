import {
  Controller,
  Post,
  Get,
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
import { createVerify } from 'crypto';
import axios, { AxiosResponse } from 'axios';
import { PaypalService } from './paypal.service';

interface CertificateCache {
  pem: string;
  expiresAt: number;
}

interface PayPalTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface PayPalVerificationResponse {
  verification_status: string;
}

@ApiTags('Webhooks - PayPal')
@Controller('webhooks/paypal')
export class PaypalController {
  private readonly logger = new Logger(PaypalController.name);
  private readonly webhookId: string;
  private readonly isProduction: boolean;
  private readonly certificateCache = new Map<string, CertificateCache>();
  private readonly CERTIFICATE_TTL_MS = 3600000; // 1 hour cache

  constructor(
    private readonly paypalService: PaypalService,
    private readonly configService: ConfigService,
  ) {
    this.webhookId = this.configService.get<string>('PAYPAL_WEBHOOK_ID', '');
    this.isProduction =
      this.configService.get<string>('PAYPAL_MODE', 'sandbox') === 'live';

    if (!this.webhookId) {
      this.logger.warn(
        'PAYPAL_WEBHOOK_ID not configured - webhook verification will fail',
      );
    }
  }

  /**
   * Verify PayPal webhook signature using RSA-SHA256 (official method)
   */
  private async verifyPayPalSignature(
    transmissionId: string,
    transmissionTime: string,
    webhookId: string,
    signature: string,
    certUrl: string,
    authAlgo: string,
    rawBody: string,
  ): Promise<boolean> {
    try {
      // 1. Validate required parameters
      if (
        !transmissionId ||
        !transmissionTime ||
        !webhookId ||
        !signature ||
        !certUrl ||
        !authAlgo
      ) {
        this.logger.error('Missing required signature parameters');
        return false;
      }

      // 2. Verify algorithm is supported
      if (!authAlgo.includes('SHA256')) {
        this.logger.error(`Unsupported auth algorithm: ${authAlgo}`);
        return false;
      }

      // 3. Calculate CRC32 of the raw body
      const crc32 = this.calculateCRC32(rawBody);

      // 4. Construct the string to verify (PayPal specification)
      const stringToVerify = `${transmissionId}|${transmissionTime}|${webhookId}|${crc32}`;

      this.logger.debug({
        message: 'Verifying signature',
        transmissionId,
        transmissionTime,
        webhookId,
        crc32,
      });

      // 5. Get PayPal's public certificate
      const pem = await this.getPayPalCertificate(certUrl);

      // 6. Verify the signature using RSA-SHA256
      const verifier = createVerify('RSA-SHA256');
      verifier.update(stringToVerify);
      verifier.end();

      const isValid = verifier.verify(pem, signature, 'base64');

      if (!isValid) {
        this.logger.error('RSA signature verification failed');
        return false;
      }

      this.logger.log('PayPal signature verified successfully');
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Signature verification error: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Alternative verification method using PayPal API (more reliable)
   */
  private async verifyWithPayPalApi(
    headers: Record<string, string>,
    rawBody: string,
  ): Promise<boolean> {
    try {
      const verificationUrl = this.isProduction
        ? 'https://api.paypal.com/v1/notifications/verify-webhook-signature'
        : 'https://api.sandbox.paypal.com/v1/notifications/verify-webhook-signature';

      let parsedBody: Record<string, unknown>;
      try {
        parsedBody = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        this.logger.error('Failed to parse webhook body as JSON');
        return false;
      }

      const verificationBody = {
        transmission_id: headers['paypal-transmission-id'],
        transmission_time: headers['paypal-transmission-time'],
        cert_url: headers['paypal-cert-url'],
        auth_algo: headers['paypal-auth-algo'],
        transmission_sig: headers['paypal-transmission-sig'],
        webhook_id: this.webhookId,
        webhook_event: parsedBody,
      };

      // Get PayPal access token
      const accessToken = await this.getPayPalAccessToken();

      const response: AxiosResponse<PayPalVerificationResponse> =
        await axios.post(verificationUrl, verificationBody, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          timeout: 10000,
        });

      const verificationStatus = response.data?.verification_status;
      const isValid = verificationStatus === 'SUCCESS';

      if (!isValid) {
        this.logger.error(
          `PayPal API verification failed: ${verificationStatus}`,
        );
      }

      return isValid;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`PayPal API verification error: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Get PayPal access token for API calls
   */
  private async getPayPalAccessToken(): Promise<string> {
    const clientId = this.configService.get<string>('PAYPAL_CLIENT_ID');
    const clientSecret = this.configService.get<string>('PAYPAL_CLIENT_SECRET');

    if (!clientId || !clientSecret) {
      throw new Error('PayPal credentials not configured');
    }

    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const tokenUrl = this.isProduction
      ? 'https://api.paypal.com/v1/oauth2/token'
      : 'https://api.sandbox.paypal.com/v1/oauth2/token';

    const response: AxiosResponse<PayPalTokenResponse> = await axios.post(
      tokenUrl,
      'grant_type=client_credentials',
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${auth}`,
        },
        timeout: 10000,
      },
    );

    return response.data.access_token;
  }

  /**
   * Get PayPal certificate from URL with caching
   */
  private async getPayPalCertificate(certUrl: string): Promise<string> {
    // Check cache first
    const cached = this.certificateCache.get(certUrl);
    if (cached && Date.now() < cached.expiresAt) {
      this.logger.debug(`Using cached certificate from ${certUrl}`);
      return cached.pem;
    }

    try {
      this.logger.debug(`Fetching certificate from ${certUrl}`);
      const response: AxiosResponse<string | { certificate?: string }> =
        await axios.get(certUrl, {
          timeout: 10000,
          responseType: 'text',
        });

      let pem: string;

      // Handle different response formats
      if (typeof response.data === 'string') {
        pem = response.data;
      } else if (
        response.data &&
        typeof response.data === 'object' &&
        'certificate' in response.data
      ) {
        pem = (response.data as { certificate: string }).certificate;
      } else {
        throw new Error('Invalid certificate format');
      }

      // Validate PEM format
      if (!pem.includes('-----BEGIN CERTIFICATE-----')) {
        throw new Error('Certificate missing BEGIN marker');
      }

      // Cache the certificate
      this.certificateCache.set(certUrl, {
        pem,
        expiresAt: Date.now() + this.CERTIFICATE_TTL_MS,
      });

      return pem;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to fetch certificate: ${errorMessage}`);
      throw new UnauthorizedException('Unable to fetch PayPal certificate');
    }
  }

  /**
   * Calculate CRC32 checksum of a string (required by PayPal)
   */
  private calculateCRC32(str: string): string {
    let crc = 0xffffffff;
    const table = this.generateCRC32Table();

    for (let i = 0; i < str.length; i++) {
      const byte = str.charCodeAt(i);
      crc = (crc >>> 8) ^ table[(crc ^ byte) & 0xff];
    }

    return (crc ^ 0xffffffff).toString(16);
  }

  /**
   * Generate CRC32 lookup table
   */
  private generateCRC32Table(): number[] {
    const table: number[] = [];
    for (let i = 0; i < 256; i++) {
      let crc = i;
      for (let j = 0; j < 8; j++) {
        crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
      }
      table[i] = crc >>> 0;
    }
    return table;
  }

  /**
   * Verify timestamp to prevent replay attacks
   */
  private verifyTimestamp(
    transmissionTime: string,
    toleranceSeconds: number = 300,
  ): void {
    const eventTime = new Date(transmissionTime).getTime();
    const now = Date.now();
    const diffSeconds = Math.abs(now - eventTime) / 1000;

    if (diffSeconds > toleranceSeconds) {
      this.logger.error(
        `Webhook timestamp too old: ${diffSeconds} seconds > ${toleranceSeconds}`,
      );
      throw new UnauthorizedException('Webhook timestamp expired');
    }
  }

  /**
   * Get raw body from request
   */
  private getRawBody(request: Request): string {
    const rawBody = (request as Request & { rawBody?: Buffer }).rawBody;
    if (rawBody) {
      return rawBody.toString();
    }
    this.logger.warn('rawBody not available, falling back to JSON.stringify');
    return JSON.stringify(request.body);
  }

  /**
   * Unified webhook handler (single endpoint for all PayPal events)
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unified PayPal webhook handler' })
  @ApiResponse({ status: 200, description: 'Webhook received successfully' })
  @ApiResponse({ status: 401, description: 'Invalid signature' })
  async handleWebhook(
    @Req() request: Request,
    @Headers('paypal-transmission-id') transmissionId?: string,
    @Headers('paypal-transmission-time') transmissionTime?: string,
    @Headers('paypal-transmission-sig') signature?: string,
    @Headers('paypal-cert-url') certUrl?: string,
    @Headers('paypal-auth-algo') authAlgo?: string,
  ): Promise<{ received: boolean; eventType?: string }> {
    const correlationId = this.generateCorrelationId();
    const startTime = Date.now();

    this.logger.log({
      message: 'Received PayPal webhook',
      correlationId,
      transmissionId,
      transmissionTime,
      authAlgo,
    });

    try {
      // 1. Validate required headers
      if (
        !transmissionId ||
        !transmissionTime ||
        !signature ||
        !certUrl ||
        !authAlgo
      ) {
        this.logger.error('Missing PayPal signature headers', {
          correlationId,
        });
        throw new UnauthorizedException('Missing PayPal signature headers');
      }

      // 2. Verify timestamp (anti-replay)
      this.verifyTimestamp(transmissionTime, 300);

      // 3. Get raw body
      const rawBody = this.getRawBody(request);
      if (!rawBody || rawBody === '{}') {
        throw new BadRequestException('Empty webhook payload');
      }

      // 4. Verify signature (using RSA method - recommended)
      let isValid = false;

      try {
        isValid = await this.verifyPayPalSignature(
          transmissionId,
          transmissionTime,
          this.webhookId,
          signature,
          certUrl,
          authAlgo,
          rawBody,
        );
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(
          `RSA verification failed, falling back to API verification: ${errorMessage}`,
        );
        // Fallback to API verification method
        isValid = await this.verifyWithPayPalApi(
          {
            'paypal-transmission-id': transmissionId,
            'paypal-transmission-time': transmissionTime,
            'paypal-cert-url': certUrl,
            'paypal-auth-algo': authAlgo,
            'paypal-transmission-sig': signature,
          },
          rawBody,
        );
      }

      if (!isValid) {
        this.logger.error('PayPal signature verification failed', {
          correlationId,
        });
        throw new UnauthorizedException('Invalid PayPal signature');
      }

      // 5. Parse payload
      let payload: Record<string, unknown>;
      try {
        payload = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        throw new BadRequestException('Invalid JSON payload');
      }

      // 6. Extract event type
      const eventType = payload.event_type as string;

      this.logger.log({
        message: 'PayPal webhook verified',
        correlationId,
        eventType,
      });

      // 7. Process webhook
      await this.paypalService.handleWebhookEvent(
        payload,
        transmissionId,
        correlationId,
      );

      const duration = Date.now() - startTime;
      this.logger.log({
        message: 'PayPal webhook processed',
        correlationId,
        duration,
        eventType,
      });

      return { received: true, eventType };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error({
        message: `PayPal webhook failed: ${errorMessage}`,
        correlationId,
        duration,
      });
      throw error;
    }
  }

  /**
   * Legacy endpoint for backward compatibility
   */
  @Post('payment-capture')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'PayPal payment capture webhook (legacy)' })
  async handlePaymentCaptureLegacy(
    @Req() request: Request,
  ): Promise<{ received: boolean }> {
    return this.handleWebhook(request);
  }

  /**
   * Health check endpoint
   */
  @Get('health')
  @HttpCode(HttpStatus.OK)
  healthCheck(): { status: string; mode: string; timestamp: string } {
    return {
      status: 'ok',
      mode: this.isProduction ? 'production' : 'sandbox',
      timestamp: new Date().toISOString(),
    };
  }

  private generateCorrelationId(): string {
    return `paypal_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }
}
