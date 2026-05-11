// analytics.module.ts
import { Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsGateway } from './analytics.gateway';
import { PrismaModule } from '@/database/prisma.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CompanyModule } from '@/company/company.module';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret =
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET;
        return { secret };
      },
    }),
    CompanyModule,
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsGateway, AnalyticsService, IdempotencyService],
  exports: [AnalyticsService, AnalyticsGateway],
})
export class AnalyticsModule {}
