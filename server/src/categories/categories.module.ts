// categories.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaModule } from '@/database/prisma.module';
import { CategoriesController } from './categories.controller';
import { CategoriesGateway } from './categories.gateway';
import { CategoriesRepository } from './categories.repository';
import { CategoriesService } from './categories.service';
import { IdempotencyService } from '@/common/services/idempotency.service';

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
  providers: [
    CategoriesRepository,
    CategoriesService,
    CategoriesGateway,
    IdempotencyService,
  ],
  exports: [CategoriesService, CategoriesRepository],
})
export class CategoriesModule {}
