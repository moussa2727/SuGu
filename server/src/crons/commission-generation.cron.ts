import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AnalyticsService } from '../analytics/analytics.service';

@Injectable()
export class CommissionGenerationCron {
  private readonly logger = new Logger(CommissionGenerationCron.name);

  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * Génère les commissions tous les 14 jours à 00h00
   * Période glissante : date courante - 14 jours → date courante
   * Seuls les managers actifs avec des ventes > 0 sur la période
   */
  @Cron('0 0 */14 * *') // Tous les 14 jours à 00h00
  async generateCommissions(): Promise<void> {
    this.logger.log('Starting commission generation cron...');

    try {
      await this.analyticsService.generateCommissionsForAllManagers();
      this.logger.log('Commission generation completed successfully');
    } catch (error) {
      this.logger.error('Error during commission generation:', error);
    }
  }
}
