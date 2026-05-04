import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ProductsService } from '../products/products.service';

@Injectable()
export class PromotionExpirationCron {
  private readonly logger = new Logger(PromotionExpirationCron.name);

  constructor(private readonly productsService: ProductsService) {}

  /**
   * Vérifie les promotions expirées toutes les heures
   * Remet discountPrice et discount à null pour les promotions expirées
   */
  @Cron(CronExpression.EVERY_HOUR)
  async expirePromotions(): Promise<void> {
    this.logger.log('Starting promotion expiration check...');

    try {
      await this.productsService.expireExpiredPromotions();
      this.logger.log('Promotion expiration check completed');
    } catch (error) {
      this.logger.error('Error during promotion expiration:', error);
    }
  }
}
