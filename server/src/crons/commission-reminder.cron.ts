import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AnalyticsService } from '../analytics/analytics.service';

@Injectable()
export class CommissionReminderCron {
  private readonly logger = new Logger(CommissionReminderCron.name);

  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * Envoie les rappels progressifs tous les jours à 09h00
   * J+3, J+7, J+10, J+14 après génération des commissions
   */
  @Cron('0 9 * * *') // Tous les jours à 09h00
  async sendCommissionReminders(): Promise<void> {
    this.logger.log('Starting commission reminders cron...');

    try {
      await this.analyticsService.sendCommissionReminders();
      this.logger.log('Commission reminders sent successfully');
    } catch (error) {
      this.logger.error('Error during commission reminders:', error);
    }
  }
}
