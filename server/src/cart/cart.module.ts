import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartGateway } from './cart.gateway';
import { MailModule } from '@/mail/mail.module';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
      }),
    }),
    MailModule,
  ],
  controllers: [CartController],
  providers: [CartService, CartGateway, IdempotencyService],
  exports: [CartService, CartGateway, IdempotencyService],
})
export class CartModule {}
