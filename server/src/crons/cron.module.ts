import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SessionCleanupCron } from './session-cleanup.cron';
import { TokenCleanupCron } from './token-cleanup.cron';
import { DatabaseBackupCron } from './database-backup.cron';
import { QueueRetryCron } from './queue-retry.cron';
import { CartCron } from './cart.cron';
import { StockCron } from './stock.cron';
import { NotificationsCron } from './notifications.cron';
import { OrdersCron } from './orders.cron';
import { MailModule } from '../mail/mail.module';
import { TokensModule } from '../tokens/tokens.module';
import { PrismaModule } from '../database/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { QueueModule } from '../queue/queue.module';
import { CacheModule } from '../cache/cache.module';
import { CartModule } from '../cart/cart.module';
import { StockModule } from '../stock/stock.module';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    MailModule,
    TokensModule,
    NotificationsModule,
    QueueModule,
    CacheModule,
    CartModule,
    StockModule,
    OrdersModule,
  ],
  providers: [
    SessionCleanupCron,
    TokenCleanupCron,
    DatabaseBackupCron,
    QueueRetryCron,
    CartCron,
    StockCron,
    NotificationsCron,
    OrdersCron,
  ],
  exports: [
    SessionCleanupCron,
    TokenCleanupCron,
    DatabaseBackupCron,
    QueueRetryCron,
    CartCron,
    StockCron,
    NotificationsCron,
    OrdersCron,
  ],
})
export class CronModule {}
