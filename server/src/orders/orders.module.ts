import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { OrdersGateway } from './orders.gateway';
import { PrismaModule } from '../database/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ProductsModule } from '../products/products.module';
import { RealTimeSalesService } from '../common/events/real-time-sales.service';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ProductsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret =
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET;
        return { secret };
      },
    }),
  ],
  controllers: [OrdersController],
  providers: [OrdersGateway, OrdersService, RealTimeSalesService],
  exports: [OrdersService],
})
export class OrdersModule {}
