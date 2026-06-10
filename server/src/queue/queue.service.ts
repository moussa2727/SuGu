import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue, Job } from 'bullmq';
import {
  EmailJobData,
  NotificationJobData,
} from '@/interfaces/queue.interface';
import { RedisService } from '@/cache/redis.service';

export interface QueueJobStats {
  id: string | number;
  name?: string;
  data: Record<string, unknown>;
  opts?: unknown;
  progress?: number;
  processedOn?: number;
  finishedOn?: number;
  failedReason?: string;
}

export interface QueueStatistics {
  name: string;
  counts: Record<string, number>;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  jobs: QueueJobStats[];
}

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @InjectQueue('email') private emailQueue: Queue,
    @InjectQueue('notifications') private notificationsQueue: Queue,
    @InjectQueue('analytics') private analyticsQueue: Queue,
    @InjectQueue('reviews') private reviewsQueue: Queue,
    @InjectQueue('backup') private backupQueue: Queue,
    @InjectQueue('report') private reportQueue: Queue,
    @InjectQueue('dlq') private dlqQueue: Queue,
    @InjectQueue('critical') private criticalQueue: Queue,
    private readonly redis: RedisService,
  ) {}

  // ==================== EMAIL QUEUE ====================

  async addEmailJob(data: EmailJobData, delay?: number): Promise<string> {
    try {
      // Déduplication via jobId stable stocké dans Redis — survit aux redémarrages
      // et fonctionne en multi-instance contrairement au Map en mémoire
      const jobId = this.generateEmailJobId(data);

      const existing = await this.emailQueue.getJob(jobId);
      if (existing) {
        const state = await existing.getState();
        if (state === 'waiting' || state === 'active') {
          this.logger.log('Email job déjà en queue, ignoré');
          return existing.id?.toString() || '';
        }
      }

      const job = await this.emailQueue.add('send-email', data, {
        jobId,
        delay,
        priority:
          data.priority === 'high' ? 1 : data.priority === 'normal' ? 2 : 3,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      });

      this.logger.log('Email job ajouté');
      return job.id?.toString() || '';
    } catch (error) {
      this.logger.error('Failed to add email job:', error);
      throw error;
    }
  }

  async forceAddEmailJob(data: EmailJobData, delay?: number): Promise<string> {
    try {
      const job = await this.emailQueue.add('send-email', data, {
        delay,
        priority:
          data.priority === 'high' ? 1 : data.priority === 'normal' ? 2 : 3,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      });

      this.logger.log('Email job forcé ajouté');
      return job.id?.toString() || '';
    } catch (error: unknown) {
      this.logger.error('Erreur ajout email job forcé');
      throw error;
    }
  }

  private generateEmailJobId(data: EmailJobData): string {
    const to = Array.isArray(data.to) ? data.to.join(',') : data.to;
    // Clé stable basée sur destinataire + sujet + heure arrondie à la minute
    // Évite les doublons sur retry rapide sans bloquer les envois légitimes
    const minuteSlot = Math.floor(Date.now() / 60_000);
    const raw = `${to}-${data.subject}-${minuteSlot}`;
    return `email-${raw.replace(/[^a-zA-Z0-9]/g, '-').substring(0, 128)}`;
  }

  async addBulkEmailJobs(jobs: EmailJobData[]): Promise<void> {
    const bulkJobs = jobs.map((job) => ({
      name: 'send-email',
      data: job,
      opts: {
        priority: job.priority === 'high' ? 1 : 2,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      },
    }));

    await this.emailQueue.addBulk(bulkJobs);
    this.logger.log(`${jobs.length} emails bulk ajoutés`);
  }

  // ==================== NOTIFICATION QUEUE ====================

  async addNotificationJob(data: NotificationJobData): Promise<string> {
    const job = await this.notificationsQueue.add('send-notification', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });

    this.logger.log('Notification job ajouté');
    return job.id?.toString() || '';
  }

  // ==================== CRITICAL QUEUE ====================

  async addCriticalJob(
    data: Record<string, unknown>,
    priority: number = 1,
  ): Promise<string> {
    const job = await this.criticalQueue.add('critical-task', data, {
      priority,
      attempts: 5,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: 50,
      removeOnFail: 10,
    });

    this.logger.log(`Critical job ajouté avec priorité ${priority}`);
    return job.id?.toString() || '';
  }

  // ==================== DEAD LETTER QUEUE ====================

  async moveToDLQ(
    queueName: string,
    jobData: Record<string, unknown>,
    error: Error,
  ): Promise<string> {
    const dlqJob = await this.dlqQueue.add(
      'failed-job',
      {
        originalQueue: queueName,
        originalData: jobData,
        error: {
          message: error.message,
          stack: error.stack,
          timestamp: new Date(),
        },
        retryCount: 0,
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 30000 },
        delay: 60000, // Retry après 1 minute
      },
    );

    this.logger.error(
      `Job déplacé vers DLQ depuis ${queueName}: ${error.message}`,
    );
    return dlqJob.id?.toString() || '';
  }

  // ==================== ANALYTICS QUEUE ====================

  async generateAnalyticsReport(reportConfig: {
    type: 'dashboard' | 'metrics' | 'performance' | 'financial';
    dateRange: { start: Date; end: Date };
    filters?: Record<string, unknown>;
    priority?: 'high' | 'normal' | 'low';
  }): Promise<string> {
    const job = await this.analyticsQueue.add(
      'generate-analytics',
      {
        ...reportConfig,
        requestedAt: new Date(),
        reportId: `analytics-${reportConfig.type}-${Date.now()}`,
      },
      {
        priority:
          reportConfig.priority === 'high'
            ? 1
            : reportConfig.priority === 'low'
              ? 3
              : 2,
        attempts: 2,
        backoff: { type: 'exponential', delay: 15000 },
        delay: reportConfig.priority === 'low' ? 30000 : 0, // Les rapports basse priorité sont retardés
      },
    );

    this.logger.log(`Report analytics programmé: ${reportConfig.type}`);
    return job.id?.toString() || '';
  }

  // ==================== REVIEWS QUEUE ====================

  async moderateReview(reviewData: {
    reviewId: string;
    contenu: string;
    rating: number;
    userId: string;
    autoModeration: boolean;
  }): Promise<string> {
    const job = await this.reviewsQueue.add(
      'moderate-review',
      {
        ...reviewData,
        submittedAt: new Date(),
        priority: this.calculateReviewPriority(reviewData),
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      },
    );

    this.logger.log(`Review soumis pour modération: ${reviewData.reviewId}`);
    return job.id?.toString() || '';
  }

  private calculateReviewPriority(reviewData: {
    rating: number;
    contenu: string;
    autoModeration: boolean;
  }): number {
    let priority = 2; // Normal par défaut

    // Haute priorité pour les 1-2 étoiles
    if (reviewData.rating <= 2) {
      priority = 1;
    }

    // Haute priorité si contenu suspect
    const suspiciousKeywords = ['spam', 'fake', 'bot'];
    if (
      suspiciousKeywords.some((keyword) =>
        reviewData.contenu.toLowerCase().includes(keyword),
      )
    ) {
      priority = 1;
    }

    return priority;
  }

  // ==================== QUEUE STATISTICS ENHANCED ====================

  async getQueueHealth(): Promise<{
    healthy: boolean;
    issues: string[];
    recommendations: string[];
    queues: Array<{
      name: string;
      status: 'healthy' | 'warning' | 'critical';
      waiting: number;
      processingTime: number;
      errorRate: number;
    }>;
  }> {
    // Essayer le cache d'abord (TTL très court: 30s pour les health checks)
    const cached = await this.redis.get<{
      healthy: boolean;
      issues: string[];
      recommendations: string[];
      queues: Array<{
        name: string;
        status: 'healthy' | 'warning' | 'critical';
        waiting: number;
        processingTime: number;
        errorRate: number;
      }>;
    }>('queue:health');

    if (cached) {
      return cached;
    }

    const queueNames = ['email', 'notifications', 'analytics', 'reviews'];

    const queueStatus = await Promise.all(
      queueNames.map(async (name) => {
        const queue = this.getQueue(name);
        const stats = await this.getQueueStats(queue, name);

        if (!stats) {
          return {
            name,
            status: 'critical' as const,
            waiting: 0,
            processingTime: 0,
            errorRate: 1,
          };
        }

        const errorRate = stats.failed / (stats.completed + stats.failed || 1);
        const avgProcessingTime = this.calculateAvgProcessingTime(stats.jobs);

        let status: 'healthy' | 'warning' | 'critical' = 'healthy';
        if (errorRate > 0.1 || stats.waiting > 1000) {
          status = 'warning';
        }
        if (errorRate > 0.25 || stats.waiting > 5000) {
          status = 'critical';
        }

        return {
          name,
          status,
          waiting: stats.waiting,
          processingTime: avgProcessingTime,
          errorRate,
        };
      }),
    );

    const issues = queueStatus
      .filter((q) => q.status !== 'healthy')
      .map(
        (q) =>
          `${q.name}: ${q.status === 'critical' ? 'CRITICAL' : 'WARNING'} (${q.waiting} waiting, ${(q.errorRate * 100).toFixed(1)}% errors)`,
      );

    const recommendations = this.generateRecommendations(queueStatus);
    const healthy = issues.length === 0;

    const result = {
      healthy,
      issues,
      recommendations,
      queues: queueStatus,
    };

    // Mettre en cache (30 secondes)
    await this.redis.set('queue:health', result, 30);

    return result;
  }

  private calculateAvgProcessingTime(jobs: QueueJobStats[]): number {
    const completedJobs = jobs.filter(
      (job) => job.processedOn && job.finishedOn,
    );
    if (completedJobs.length === 0) {
      return 0;
    }

    const totalTime = completedJobs.reduce((sum, job) => {
      return sum + ((job.finishedOn || 0) - (job.processedOn || 0));
    }, 0);

    return totalTime / completedJobs.length;
  }

  private generateRecommendations(
    queueStatus: Array<{
      name: string;
      status: 'healthy' | 'warning' | 'critical';
      waiting: number;
      processingTime: number;
      errorRate: number;
    }>,
  ): string[] {
    const recommendations: string[] = [];

    queueStatus.forEach((queue) => {
      if (queue.waiting > 1000) {
        recommendations.push(
          `Scale up ${queue.name} queue workers (${queue.waiting} jobs waiting)`,
        );
      }
      if (queue.errorRate > 0.1) {
        recommendations.push(
          `Investigate ${queue.name} errors (${(queue.errorRate * 100).toFixed(1)}% failure rate)`,
        );
      }
      if (queue.processingTime > 30000) {
        recommendations.push(
          `Optimize ${queue.name} processing time (${queue.processingTime}ms avg)`,
        );
      }
    });

    return recommendations;
  }

  // ==================== REPORT QUEUE ====================

  async generateReport(
    reportType: string,
    params: Record<string, unknown>,
  ): Promise<string> {
    const job = await this.reportQueue.add(
      'generate-report',
      {
        type: reportType,
        params: params,
        generatedAt: new Date(),
      },
      {
        attempts: 2,
        backoff: { type: 'exponential', delay: 5000 },
      },
    );

    this.logger.log(`Report job ajouté - ${reportType}`);
    return job.id?.toString() || '';
  }

  // ==================== QUEUE STATISTICS ====================

  async getAllQueues(): Promise<QueueStatistics[]> {
    // Essayer le cache d'abord (TTL: 60s)
    const cached = await this.redis.get<QueueStatistics[]>('queue:all');
    if (cached) {
      return cached;
    }

    const queues: QueueStatistics[] = [];
    const queueNames = ['email', 'notifications', 'analytics', 'reviews'];

    for (const queueName of queueNames) {
      const queue = this.getQueue(queueName);
      if (queue) {
        const stats = await this.getQueueStats(queue, queueName);
        if (stats) {
          queues.push(stats);
        }
      }
    }

    // Mettre en cache (60 secondes)
    await this.redis.set('queue:all', queues, 60);

    return queues;
  }

  async getQueueByName(queueName: string) {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }
    return this.getQueueStats(queue, queueName);
  }

  private async getQueueStats(
    queue: Queue,
    name: string,
  ): Promise<QueueStatistics | null> {
    if (!queue) {
      return null;
    }

    try {
      const [counts, waiting, active, completed, failed] = await Promise.all([
        queue.getJobCounts(),
        queue.getWaiting(),
        queue.getActive(),
        queue.getCompleted(),
        queue.getFailed(),
      ]);

      const transformJob = (job: Job<unknown>): QueueJobStats => {
        let progressValue: number | undefined;
        try {
          const progress = job.progress;
          progressValue =
            typeof progress === 'number'
              ? progress
              : typeof progress === 'object' &&
                  progress !== null &&
                  'value' in progress &&
                  typeof (progress as { value?: unknown }).value === 'number'
                ? (progress as { value: number }).value
                : undefined;
          progressValue = typeof progress === 'number' ? progress : undefined;
        } catch {
          progressValue = undefined;
        }

        return {
          id: job.id || '',
          name: job.name,
          data: job.data as Record<string, unknown>,
          opts: job.opts,
          progress: progressValue,
          processedOn: job.processedOn,
          finishedOn: job.finishedOn,
          failedReason: job.failedReason,
        };
      };

      return {
        name,
        counts,
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length,
        jobs: [
          ...waiting.slice(0, 10).map(transformJob),
          ...active.map(transformJob),
          ...completed.slice(-10).map(transformJob),
          ...failed.slice(-10).map(transformJob),
        ],
      };
    } catch (error) {
      this.logger.error(`Error getting stats for queue ${name}:`, error);
      return null;
    }
  }

  // ==================== GENERIC JOB METHOD ====================

  async addJob(
    queueName: string,
    jobData: Record<string, unknown>,
    options?: {
      delay?: number;
      priority?: number;
      attempts?: number;
    },
  ): Promise<string> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const job = await queue.add('generic-job', jobData, {
      delay: options?.delay,
      priority: options?.priority || 2,
      attempts: options?.attempts || 3,
      backoff: { type: 'exponential', delay: 5000 },
    });

    this.logger.log(`Generic job ajouté à ${queueName}`);
    return job.id?.toString() || '';
  }

  async addInvoiceGenerationJob(
    orderId: string,
    userId: string,
  ): Promise<string> {
    const job = await this.criticalQueue.add(
      'generate-invoice',
      {
        orderId,
        userId,
        timestamp: new Date().toISOString(),
      },
      {
        priority: 1, // Haute priorité
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 50,
        removeOnFail: 10,
      },
    );

    this.logger.log(`Invoice generation job added for order ${orderId}`);
    return job.id?.toString() || '';
  }

  // ==================== UTILS ====================

  async getJobStatus(
    queueName: string,
    jobId: string,
  ): Promise<{
    id: string | number;
    state: string;
    progress: number;
    data: Record<string, unknown>;
    attempts: number;
    timestamp: number;
    finishedOn?: number;
    failedReason?: string;
    processedOn?: number;
  } | null> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const jobData = (await queue.getJob(jobId)) as Job<
      Record<string, unknown>
    > | null;
    if (!jobData) {
      return null;
    }

    const state = await jobData.getState();
    const progress = jobData.progress;

    let jobDataRecord: Record<string, unknown>;
    if (typeof jobData.data === 'object' && jobData.data !== null) {
      jobDataRecord = jobData.data;
    } else {
      jobDataRecord = {};
    }

    return {
      id: jobData.id || '',
      state,
      progress: typeof progress === 'number' ? progress : 0,
      data: jobDataRecord,
      attempts: jobData.attemptsMade,
      timestamp: jobData.timestamp,
      finishedOn: jobData.finishedOn,
      failedReason: jobData.failedReason,
    };
  }
  async pauseQueue(queueName: string): Promise<void> {
    const queue = this.getQueue(queueName);

    const isPaused = await queue.isPaused();
    if (isPaused) {
      this.logger.debug(`Queue ${queueName} is already paused, skipping`);
      return;
    }

    await queue.pause();
    this.logger.log(`Queue ${queueName} mise en pause`);
    await this.invalidateQueueCache();
  }

  async resumeQueue(queueName: string): Promise<void> {
    const queue = this.getQueue(queueName);

    const isPaused = await queue.isPaused();
    if (!isPaused) {
      this.logger.debug(`Queue ${queueName} is already running, skipping`);
      return;
    }

    await queue.resume();
    this.logger.log(`Queue ${queueName} reprise`);
    await this.invalidateQueueCache();
  }

  async cleanQueue(
    queueName: string,
    status: 'completed' | 'failed' | 'delayed',
  ): Promise<number> {
    const queue = this.getQueue(queueName);

    const statusMap = {
      completed: 0,
      failed: 1,
      delayed: 2,
    };

    const jobs = await queue.getJobs([status]);
    if (jobs.length === 0) {
      this.logger.debug(`No ${status} jobs to clean in ${queueName}`);
      return 0;
    }

    const cleaned = await queue.clean(0, statusMap[status]);
    const count = Array.isArray(cleaned) ? cleaned.length : 0;
    this.logger.log(`${count} jobs ${status} nettoyés de ${queueName}`);
    await this.invalidateQueueCache();
    return count;
  }
  /**
   * Invalide tous les caches liés aux queues
   */
  private async invalidateQueueCache(): Promise<void> {
    await this.redis.del('queue:health');
    await this.redis.del('queue:all');
    this.logger.debug('Cache des queues invalidé');
  }

  private getQueue(name: string): Queue {
    const queues: Record<string, Queue> = {
      email: this.emailQueue,
      notifications: this.notificationsQueue,
      analytics: this.analyticsQueue,
      reviews: this.reviewsQueue,
      backup: this.backupQueue,
      report: this.reportQueue,
      dlq: this.dlqQueue,
      critical: this.criticalQueue,
    };
    return queues[name];
  }

  async closeAllQueues(): Promise<void> {
    await Promise.all([
      this.emailQueue.close(),
      this.notificationsQueue.close(),
      this.analyticsQueue.close(),
      this.reviewsQueue.close(),
      this.backupQueue.close(),
      this.reportQueue.close(),
      this.dlqQueue.close(),
      this.criticalQueue.close(),
    ]);
    this.logger.log('Toutes les queues fermées');
  }
}
