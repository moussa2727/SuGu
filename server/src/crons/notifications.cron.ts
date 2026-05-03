import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class NotificationsCron {
  private readonly logger = new Logger(NotificationsCron.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async runProcessEmailQueue(): Promise<void> {
    await this.notificationsService.processEmailQueue();
    this.logger.log('Cron notifications: processEmailQueue executed');
  }
}
