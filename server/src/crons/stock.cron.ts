import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { StockService } from '../stock/stock.service';

@Injectable()
export class StockCron {
  private readonly logger = new Logger(StockCron.name);

  constructor(private readonly stockService: StockService) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async runCheckLowStockAndSendAlerts(): Promise<void> {
    await this.stockService.checkLowStockAndSendAlerts();
    this.logger.log('Cron stock: checkLowStockAndSendAlerts executed');
  }

  @Cron(CronExpression.EVERY_HOUR)
  async runSendHourlyAlerts(): Promise<void> {
    await this.stockService.sendHourlyAlerts();
    this.logger.log('Cron stock: sendHourlyAlerts executed');
  }

  @Cron(CronExpression.EVERY_WEEK)
  async runSendWeeklyAlerts(): Promise<void> {
    await this.stockService.sendWeeklyAlerts();
    this.logger.log('Cron stock: sendWeeklyAlerts executed');
  }
}
