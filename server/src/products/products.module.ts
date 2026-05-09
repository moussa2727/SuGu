// products.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaModule } from '@/database/prisma.module';
import { CloudinaryModule } from '@/common/cloudinary/cloudinary.module';
import { CartModule } from '@/cart/cart.module';
import { ProductsController } from '@/products/products.controller';
import { ProductsUploadController } from '@/products/products-upload.controller';
import { ProductsGateway } from '@/products/products.gateway';
import { ProductsRepository } from '@/products/repositories/products.repository';
import { ProductsService } from '@/products/products.service';
import { RealTimeSalesService } from '@/common/events/real-time-sales.service';
import { AppEventsService } from '@/common/events/app-events.service';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    PrismaModule,
    CloudinaryModule,
    CartModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
      }),
    }),
  ],
  controllers: [ProductsController, ProductsUploadController],
  providers: [
    AppEventsService,
    RealTimeSalesService,
    ProductsGateway,
    ProductsService,
    ProductsRepository,
    IdempotencyService,
  ],
  exports: [ProductsService, ProductsRepository],
})
export class ProductsModule {}
