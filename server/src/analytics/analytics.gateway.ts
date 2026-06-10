// analytics.gateway.ts - Version complète corrigée

import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards, UnauthorizedException } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { FixedInterval } from './analytics.period.helper';
import {
  AppEventsService,
  AnalyticsRealtimeEvent,
} from '@/common/events/app-events.service';
import { BaseGateway } from '@/common/events/base.gateway';
import type { AuthenticatedSocket } from '@/common/events/base.gateway';

interface SalesReportPayload {
  days?: number;
}
interface TopProductsPayload {
  limit?: number;
}

@WebSocketGateway({
  namespace: '/analytics',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class AnalyticsGateway extends BaseGateway {
  constructor(
    private readonly analyticsService: AnalyticsService,
    appEvents: AppEventsService,
  ) {
    super({ namespace: '/analytics', verboseLogging: false }, appEvents);
  }

  // ── AppEvents handler ──────────────────────────────────────────────────────

  protected override onAnalyticsEvent(event: AnalyticsRealtimeEvent): void {
    switch (event.type) {
      case 'dashboard:updated':
        if (event.managerId) {
          this.emitToManager(event.managerId, 'dashboard:updated', {
            data: event.data,
            managerId: event.managerId,
            timestamp: event.timestamp,
          });
        } else {
          this.emitToAdmins('dashboard:updated', {
            data: event.data,
            timestamp: event.timestamp,
          });
        }
        this.logger.log(
          `dashboard:updated → ${event.managerId ? `manager:${event.managerId}` : 'admins'}`,
        );
        break;

      case 'commission:updated':
        this.emitToManager(event.managerId, 'commission:updated', {
          data: event.data,
          managerId: event.managerId,
          timestamp: event.timestamp,
        });
        this.emitToAdmins('commission:updated', {
          data: event.data,
          managerId: event.managerId,
          timestamp: event.timestamp,
        });
        this.logger.log(`commission:updated → manager:${event.managerId}`);
        break;

      case 'stock:alert_triggered':
        this.emitToManager(event.managerId, 'stock:alert', {
          data: event.data,
          managerId: event.managerId,
          timestamp: event.timestamp,
        });
        this.emitToAdmins('stock:alert', {
          data: event.data,
          managerId: event.managerId,
          timestamp: event.timestamp,
        });
        this.logger.log(`stock:alert → manager:${event.managerId}`);
        break;
    }
  }

  // ── Méthodes d'émission temps réel ────────────────────────────────────────

  emitDashboardUpdate(
    managerId: string | null,
    data: Partial<unknown>,
    triggeredBy: string,
  ): void {
    this.appEvents.emitAnalytics({
      type: 'dashboard:updated',
      data,
      managerId: managerId ?? null,
      triggeredBy,
      timestamp: new Date(),
    });
  }

  emitCommissionUpdate(
    managerId: string,
    commissionData: unknown,
    triggeredBy: string,
  ): void {
    this.appEvents.emitAnalytics({
      type: 'commission:updated',
      data: commissionData,
      managerId,
      triggeredBy,
      timestamp: new Date(),
    });
  }

  // ── Message handlers ───────────────────────────────────────────────────────

  @SubscribeMessage('getDashboardStats')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async getDashboardStats(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getRequiredUser(client);
    if (user.role === UserRole.MANAGER && user.managerProfileId) {
      return this.analyticsService.getManagerDashboard(
        user.managerProfileId,
        user as any,
      );
    }
    return this.analyticsService.getDashboardStats();
  }

  @SubscribeMessage('getSalesReport')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async getSalesReport(@MessageBody() payload: SalesReportPayload) {
    return this.analyticsService.getSalesReport(payload?.days ?? 30);
  }

  @SubscribeMessage('getTopProducts')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async getTopProducts(@MessageBody() payload: TopProductsPayload) {
    return this.analyticsService.getTopProducts(payload?.limit ?? 10);
  }

  @SubscribeMessage('getManagerStats')
  @Roles(UserRole.ADMIN)
  async getManagerStats() {
    return this.analyticsService.getManagerStats();
  }

  @SubscribeMessage('getManagerDashboard')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async getManagerDashboard(
    @MessageBody() payload: { managerId: string; from?: string; to?: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);

    if (
      user.role === UserRole.MANAGER &&
      user.managerProfileId !== payload.managerId
    ) {
      throw new UnauthorizedException(
        "Vous ne pouvez accéder qu'à vos propres données",
      );
    }

    const period =
      payload.from && payload.to
        ? { from: new Date(payload.from), to: new Date(payload.to) }
        : undefined;

    return this.analyticsService.getManagerDashboard(
      payload.managerId,
      user as any,
      period,
    );
  }

  @SubscribeMessage('getManagerCommissions')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetManagerCommissions(
    @MessageBody() data: { managerId?: string; period?: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    const managerId =
      user.role === UserRole.MANAGER ? user.managerProfileId : data.managerId;

    if (!managerId) throw new Error('Manager ID requis');

    return this.analyticsService.getAllCommissions(managerId, user as any);
  }

  @SubscribeMessage('getCommissions')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async getCommissions(
    @MessageBody() payload: { managerId?: string; status?: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    return this.handleGetManagerCommissions(
      { managerId: payload?.managerId, period: payload?.status },
      client,
    );
  }

  @SubscribeMessage('getManagerDashboardComparison')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async getManagerDashboardComparison(
    @MessageBody()
    payload: {
      managerId: string;
      interval?: FixedInterval;
      from?: string;
      to?: string;
    },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);

    if (
      user.role === UserRole.MANAGER &&
      user.managerProfileId !== payload.managerId
    ) {
      throw new UnauthorizedException(
        "Vous ne pouvez accéder qu'à vos propres données",
      );
    }

    return this.analyticsService.getManagerDashboardWithComparison(
      payload.managerId,
      user as any,
      {
        interval: payload.interval,
        from: payload.from ? new Date(payload.from) : undefined,
        to: payload.to ? new Date(payload.to) : undefined,
      },
    );
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket): void {
    client.emit('pong');
  }
}
