import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SessionCleanupCron } from './session-cleanup.cron';
import { TokenCleanupCron } from './token-cleanup.cron';
import { DatabaseBackupCron } from './database-backup.cron';
import { QueueRetryCron } from './queue-retry.cron';
import { MailModule } from '../mail/mail.module';
import { TokensModule } from '../tokens/tokens.module';
import { PrismaModule } from '../database/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { QueueModule } from '../queue/queue.module';
import { CacheModule } from '../cache/cache.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    MailModule,
    TokensModule,
    NotificationsModule,
    QueueModule,
    CacheModule,
  ],
  providers: [
    SessionCleanupCron,
    TokenCleanupCron,
    DatabaseBackupCron,
    QueueRetryCron,
  ],
  exports: [
    SessionCleanupCron,
    TokenCleanupCron,
    DatabaseBackupCron,
    QueueRetryCron,
  ],
})
export class CronModule {}
