import { Module } from '@nestjs/common';
import { StockController } from '@/stock/stock.controller';
import { StockService } from '@/stock/stock.service';
import { StockGateway } from '@/stock/stock.gateway';
import { PrismaModule } from '@/database/prisma.module';
import { MailModule } from '@/mail/mail.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
        signOptions: { expiresIn: '1d' },
      }),
    }),

    PrismaModule,
    MailModule,
  ],
  controllers: [StockController],
  providers: [StockService, StockGateway, IdempotencyService],
  exports: [StockService],
})
export class StockModule {}
