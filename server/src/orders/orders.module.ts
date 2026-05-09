// orders.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { PrismaModule } from '@/database/prisma.module';
import { CacheModule } from '@/cache/cache.module';
import { QueueModule } from '@/queue/queue.module';
import { NotificationsModule } from '@/notifications/notifications.module';
import { ProductsModule } from '@/products/products.module';
import { AuthModule } from '@/auth/auth.module';
import { AnalyticsModule } from '@/analytics/analytics.module';

import { OrdersController } from './orders.controller';
import { OrdersGateway } from './orders.gateway';
import { OrdersService } from './orders.service';
import { RealTimeSalesService } from '@/common/events/real-time-sales.service';
import { InvoiceModule } from '@/common/invoice/invoice.module';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    PrismaModule,
    CacheModule,
    QueueModule,
    InvoiceModule,
    NotificationsModule,
    ProductsModule,
    AuthModule,
    AnalyticsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
      }),
    }),
  ],
  controllers: [OrdersController],
  providers: [OrdersService, OrdersGateway, RealTimeSalesService, IdempotencyService],
  exports: [OrdersService],
})
export class OrdersModule {}
