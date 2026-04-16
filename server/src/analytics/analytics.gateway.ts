import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { AnalyticsService } from './analytics.service';

interface SalesReportPayload {
  days?: number;
}

interface TopProductsPayload {
  limit?: number;
}

@WebSocketGateway({
  namespace: '/analytics',
})
export class AnalyticsGateway {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @SubscribeMessage('getDashboardStats')
  async getDashboardStats() {
    return this.analyticsService.getDashboardStats();
  }

  @SubscribeMessage('getSalesReport')
  async getSalesReport(@MessageBody() payload: SalesReportPayload) {
    return this.analyticsService.getSalesReport(payload?.days ?? 30);
  }

  @SubscribeMessage('getTopProducts')
  async getTopProducts(@MessageBody() payload: TopProductsPayload) {
    return this.analyticsService.getTopProducts(payload?.limit ?? 10);
  }

  @SubscribeMessage('getManagerStats')
  async getManagerStats() {
    return this.analyticsService.getManagerStats();
  }
}
