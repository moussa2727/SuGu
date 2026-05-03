// ============================================================================
// CATEGORIES MODULE - Configuration centrale du module catégories
// ============================================================================
// Ordre d'export: Repository -> Service -> Gateway -> Controller
// ============================================================================

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

// Modules externes
import { PrismaModule } from '@/database/prisma.module';

// Controllers
import { CategoriesController } from './categories.controller';

// Gateway
import { CategoriesGateway } from './categories.gateway';

// Services (ordre: repository -> service principal)
import { CategoriesRepository } from './categories.repository';
import { CategoriesService } from './categories.service';

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
      }),
    }),
  ],
  controllers: [CategoriesController],
  providers: [CategoriesRepository, CategoriesService, CategoriesGateway],
  exports: [CategoriesService, CategoriesRepository],
})
export class CategoriesModule {}
