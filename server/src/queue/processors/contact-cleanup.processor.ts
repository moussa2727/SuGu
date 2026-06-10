import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/cache/redis.service';

@Processor('contact-cleanup')
export class ContactCleanupProcessor extends WorkerHost {
  private readonly logger = new Logger(ContactCleanupProcessor.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    if (job.name === 'delete-old-messages') {
      return await this.deleteOldMessages();
    }
  }

  private async deleteOldMessages() {
    const cacheKey = 'contact:cleanup:last';
    const lastCleanup = await this.redis.get(cacheKey);

    if (
      lastCleanup &&
      Date.now() - new Date(lastCleanup as string).getTime() < 604800000
    ) {
      this.logger.log(
        'Skipping contact cleanup (already done within last week)',
      );
      return { skipped: true, reason: 'recently_cleaned' };
    }

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const result = await this.prisma.contact.deleteMany({
      where: { createdAt: { lt: oneYearAgo } },
    });
    this.logger.log(`Deleted ${result.count} old contact messages`);
    await this.redis.set(cacheKey, new Date().toISOString(), 604800);
    return { deleted: result.count };
  }
}
