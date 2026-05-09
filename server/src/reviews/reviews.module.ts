import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ReviewsController } from './reviews.controller';
import { ReviewsGateway } from './reviews.gateway';
import { ReviewsService } from './reviews.service';
import { PrismaModule } from '@/database/prisma.module';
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
  controllers: [ReviewsController],
  providers: [ReviewsService, ReviewsGateway,    IdempotencyService,
  ],
  exports: [ReviewsService],
})
export class ReviewsModule {}
