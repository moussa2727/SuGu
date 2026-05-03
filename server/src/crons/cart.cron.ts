import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CartService } from '../cart/cart.service';

@Injectable()
export class CartCron {
  private readonly logger = new Logger(CartCron.name);

  constructor(private readonly cartService: CartService) {}

  @Cron('0 2 * * *')
  async runMarkAbandonedCarts(): Promise<void> {
    await this.cartService.markAbandonedCarts();
    this.logger.log('Cron cart: markAbandonedCarts executed');
  }

  @Cron('0 3 * * *')
  async runCleanupAbandonedCarts(): Promise<void> {
    await this.cartService.cleanupAbandonedCarts();
    this.logger.log('Cron cart: cleanupAbandonedCarts executed');
  }

  @Cron('0 1 * * 0')
  async runExpireClientCarts(): Promise<void> {
    await this.cartService.expireClientCarts();
    this.logger.log('Cron cart: expireClientCarts executed');
  }
}
