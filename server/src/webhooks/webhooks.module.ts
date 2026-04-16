import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { StripeController } from './stripe/stripe.controller';
import { StripeService } from './stripe/stripe.service';
import { OrangeController } from './orange/orange.controller';
import { OrangeService } from './orange/orange.service';
import { PaypalController } from './paypal/paypal.controller';
import { PaypalService } from './paypal/paypal.service';
import { WebhooksGateway } from './webhooks.gateway';

@Module({
  imports: [JwtModule.register({})],
  controllers: [StripeController, OrangeController, PaypalController],
  providers: [StripeService, OrangeService, PaypalService, WebhooksGateway],
  exports: [WebhooksGateway, StripeService, OrangeService, PaypalService],
})
export class WebhooksModule {}
