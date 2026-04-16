import { registerAs } from '@nestjs/config';

export interface StripeConfig {
  secretKey: string;
  webhookSecret: string;
  currency: string;
  paymentMethods: string[];
  webhookTolerance: number;
  // Plans
  prices: {
    basic: string;
    pro: string;
    enterprise: string;
  };
  // Timeouts
  timeout: number;
  maxRetries: number;
}

export default registerAs(
  'stripe',
  (): StripeConfig => ({
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    currency: process.env.STRIPE_CURRENCY || 'mad',
    paymentMethods: ['card', 'cashapp', 'link'],
    webhookTolerance: parseInt(
      process.env.STRIPE_WEBHOOK_TOLERANCE || '300',
      10,
    ),

    prices: {
      basic: process.env.STRIPE_PRICE_BASIC || '',
      pro: process.env.STRIPE_PRICE_PRO || '',
      enterprise: process.env.STRIPE_PRICE_ENTERPRISE || '',
    },

    timeout: parseInt(process.env.STRIPE_TIMEOUT || '30000', 10),
    maxRetries: parseInt(process.env.STRIPE_MAX_RETRIES || '3', 10),
  }),
);
