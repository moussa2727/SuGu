import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { QueueService } from '../queue/queue.service';
import { InjectQueue } from '@nestjs/bull';
import { Job } from 'bull';
import type { Queue } from 'bull';
import { MailService } from '../mail/mail.service';

interface FailedJobRecord {
  jobId: string;
  queueName: string;
  attemptsMade: number;
  failedAt: Date;
  data?: unknown;
  error?: string;
  notified: boolean;
}

@Injectable()
export class QueueRetryCron {
  private readonly logger = new Logger(QueueRetryCron.name);
  private failedJobs: FailedJobRecord[] = [];

  constructor(
    private readonly queueService: QueueService,
    private readonly mailService: MailService,
    @InjectQueue('email') private readonly emailQueue: Queue,
    @InjectQueue('notifications') private readonly notificationsQueue: Queue,
    @InjectQueue('payment') private readonly paymentsQueue: Queue,
  ) {}

  /**
   * Retry des jobs échoués toutes les 10 minutes
   */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async retryFailedJobs(): Promise<void> {
    this.logger.log('Vérification des jobs échoués à relancer');

    try {
      const queues = [
        { name: 'email', queue: this.emailQueue },
        { name: 'notifications', queue: this.notificationsQueue },
        { name: 'payment', queue: this.paymentsQueue },
      ];

      let totalRetried = 0;

      for (const { name, queue } of queues) {
        const failedJobs = await queue.getFailed();

        if (failedJobs.length === 0) {
          continue;
        }

        this.logger.log(
          `${failedJobs.length} jobs échoués trouvés dans ${name}`,
        );

        for (const job of failedJobs) {
          // Vérifier le nombre de tentatives
          if (job.attemptsMade < 3) {
            await job.retry();
            totalRetried++;
            this.logger.log(
              `Job ${job.id} relancé (tentative ${job.attemptsMade + 1})`,
            );
          } else {
            // Trop de tentatives, déplacer vers DLQ
            this.moveToDLQ(job, name);
            await job.remove();
          }
        }
      }

      if (totalRetried > 0) {
        this.logger.log(`${totalRetried} jobs relancés avec succès`);
      } else {
        this.logger.log('Aucun job à relancer');
      }
    } catch (error) {
      this.logger.error(
        `Erreur retry jobs: ${(error as Error).message}`,
        (error as Error).stack,
      );
    }
  }

  /**
   * Nettoyage des jobs complétés (plus de 7 jours)
   * Exécuté tous les jours à 4h du matin
   */
  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  async cleanupCompletedJobs(): Promise<void> {
    this.logger.log('Nettoyage des anciens jobs complétés');

    try {
      const queues = [
        this.emailQueue,
        this.notificationsQueue,
        this.paymentsQueue,
      ];

      const cutoffTime = Date.now() - 7 * 24 * 60 * 60 * 1000; // 7 jours

      for (const queue of queues) {
        const completedJobs = await queue.getCompleted();
        const oldJobs = completedJobs.filter(
          (job) => job.finishedOn && job.finishedOn < cutoffTime,
        );

        for (const job of oldJobs) {
          await job.remove();
        }

        if (oldJobs.length > 0) {
          this.logger.log(`${oldJobs.length} jobs supprimés de ${queue.name}`);
        }
      }

      this.logger.log('Nettoyage des jobs terminé');
    } catch (error) {
      this.logger.error(
        `❌ Erreur nettoyage jobs: ${(error as Error).message}`,
        (error as Error).stack,
      );
    }
  }

  private moveToDLQ(job: Job, queueName: string): void {
    const failedJob: FailedJobRecord = {
      jobId: String(job.id),
      queueName,
      attemptsMade: job.attemptsMade,
      failedAt: new Date(),
      data: job.data,
      error: job.failedReason,
      notified: false,
    };

    this.failedJobs.push(failedJob);

    this.logger.warn(
      `📛 Job ${job.id} de ${queueName} déplacé vers DLQ après ${job.attemptsMade} tentatives`,
    );
  }

  /**
   * Alerte quotidienne à 6h00 pour les jobs échoués du jour précédent
   */
  @Cron('0 6 * * *')
  async sendDailyFailureAlert(): Promise<void> {
    this.logger.log('🚨 Vérification des alertes jobs échoués (6h00)');

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const today = new Date(yesterday);
    today.setDate(today.getDate() + 1);

    const yesterdayFailures = this.failedJobs.filter(
      (job) =>
        job.failedAt >= yesterday && job.failedAt < today && !job.notified,
    );

    if (yesterdayFailures.length === 0) {
      this.logger.log('Aucun job échoué hier');
      return;
    }

    // Grouper par queue
    const byQueue = yesterdayFailures.reduce(
      (acc, job) => {
        acc[job.queueName] = (acc[job.queueName] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    this.logger.warn(
      `ALERTE: ${yesterdayFailures.length} jobs échoués hier:\n` +
        Object.entries(byQueue)
          .map(([queue, count]) => `  - ${queue}: ${count}`)
          .join('\n'),
    );

    // Marquer comme notifiés
    yesterdayFailures.forEach((job) => (job.notified = true));

    // Envoyer email aux admins via MailService
    await this.mailService.sendFailedJobsAlert({
      date: yesterday.toLocaleDateString('fr-FR'),
      totalFailed: yesterdayFailures.length,
      byQueue,
      jobs: yesterdayFailures.map((job) => ({
        jobId: job.jobId,
        queueName: job.queueName,
        attemptsMade: job.attemptsMade,
        failedAt: job.failedAt.toLocaleString('fr-FR'),
        error: job.error,
      })),
      companyName: process.env.COMPANY_NAME!,
      frontendUrl: process.env.FRONTEND_URL!,
    });
  }
}
