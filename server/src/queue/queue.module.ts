// queue.module.ts
import { BullModule } from '@nestjs/bull';
import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QueueService } from './queue.service';
import { QueueController } from './queue.controller';
import { EmailProcessor } from './processors/email.processor';
import { CommonModule } from '@/common/common.module';
import { CloudinaryModule } from '@/common/cloudinary/cloudinary.module';
import { RedisConfig } from '@/config/redis.config';
import { NotificationProcessor } from './processors/notification.processor';
import { InvoiceProcessor } from './processors/invoice.processor';
import { InvoiceModule } from '@/common/invoice/invoice.module'; // AJOUTER
import { IdempotencyService } from '@/common/services/idempotency.service';
import { SystemBackupProcessor } from './processors/system-backup.processor';
import { ContactCleanupProcessor } from './processors/contact-cleanup.processor';
import { PrismaModule } from '@/database/prisma.module';
import { CacheModule } from '@/cache/cache.module';

// Configuration BullMQ
const BULL_QUEUE_ATTEMPTS = 5;
const BULL_BACKOFF_DELAY = 10000;
const BULL_REMOVE_ON_COMPLETE = 100;
const BULL_REMOVE_ON_FAIL = 500;
const BULL_STALLED_INTERVAL = 30000;
const BULL_MAX_STALLED_COUNT = 1;

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisConfig = configService.get<RedisConfig>('redis');
        if (!redisConfig?.enabled) {
          throw new Error(
            'Redis est désactivé. Impossible de configurer BullMQ.',
          );
        }
        return {
          connection: {
            redis: redisConfig.url,
          },
          defaultJobOptions: {
            attempts: BULL_QUEUE_ATTEMPTS,
            backoff: {
              type: 'exponential',
              delay: BULL_BACKOFF_DELAY,
            },
            removeOnComplete: BULL_REMOVE_ON_COMPLETE,
            removeOnFail: BULL_REMOVE_ON_FAIL,
            jobId: undefined,
            delay: 0,
            priority: 0,
          },
          settings: {
            stalledInterval: BULL_STALLED_INTERVAL,
            maxStalledCount: BULL_MAX_STALLED_COUNT,
          },
        };
      },
    }),
    BullModule.registerQueue(
      { name: 'email' },
      { name: 'notifications' },
      { name: 'analytics' },
      { name: 'reviews' },
      { name: 'backup' },
      { name: 'system-backup' },
      { name: 'contact-cleanup' },
      { name: 'report' },
      { name: 'dlq' },
      { name: 'critical' },
    ),
    CommonModule,
    CloudinaryModule,
    InvoiceModule,
    PrismaModule,
    CacheModule,
  ],
  providers: [
    QueueService,
    QueueController,
    EmailProcessor,
    NotificationProcessor,
    InvoiceProcessor,
    SystemBackupProcessor,
    IdempotencyService,
  ],
  exports: [QueueService, BullModule],
})
export class QueueModule {}
