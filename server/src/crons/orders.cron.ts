import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class OrdersCron {
  private readonly logger = new Logger(OrdersCron.name);

  constructor(private readonly ordersService: OrdersService) {}

  @Cron(CronExpression.EVERY_30_MINUTES)
  async runAutoCancelExpiredOrders(): Promise<void> {
    await this.ordersService.autoCancelExpiredOrders();
    this.logger.log('Cron orders: autoCancelExpiredOrders executed');
  }
}
