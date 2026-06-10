// favorites.module.ts
// ============================================================================
// FAVORITES MODULE - Version complète avec Gateway
// ============================================================================

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaModule } from '@/database/prisma.module';
import { ProductsModule } from '@/products/products.module';
import { FavoritesController } from './favorites.controller';
import { FavoritesService } from './favorites.service';
import { FavoritesGateway } from './favorites.gateway';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    PrismaModule,
    ProductsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
      }),
    }),
  ],
  controllers: [FavoritesController],
  providers: [FavoritesService, FavoritesGateway, IdempotencyService],
  exports: [FavoritesService],
})
export class FavoritesModule {}
