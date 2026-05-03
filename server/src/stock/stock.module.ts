import { Module } from '@nestjs/common';
import { StockController } from '@/stock/stock.controller';
import { StockService } from '@/stock/stock.service';
import { StockGateway } from '@/stock/stock.gateway';
import { PrismaModule } from '@/database/prisma.module';
import { MailModule } from '@/mail/mail.module';

@Module({
  imports: [PrismaModule, MailModule],
  controllers: [StockController],
  providers: [StockService, StockGateway],
  exports: [StockService],
})
export class StockModule {}
