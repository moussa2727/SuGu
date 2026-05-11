// ============================================================================
// ANALYTICS GATEWAY — étend BaseGateway
// ============================================================================
//
// Suppression de JwtService : BaseGateway gère handleConnection, joinUserRooms
// et l'authentification via WsJwtGuard — plus besoin de décoder le token ici.
//
// Les méthodes emitDashboardUpdate / emitCommissionUpdate / emitStockAlert
// restent publiques pour être appelées depuis AnalyticsService si besoin.
//
// ============================================================================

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
import { AppEventsService } from '@/common/events/app-events.service';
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

  // ── Méthodes d'émission temps réel ────────────────────────────────────────
  // Appelées depuis AnalyticsService (ou OrdersService) pour pousser des
  // mises à jour de dashboard sans attendre une requête WS du client.

  emitDashboardUpdate(managerId: string | null, data: Partial<unknown>): void {
    if (managerId) {
      this.emitToManager(managerId, 'dashboard:updated', { data, managerId });
    } else {
      this.emitToAdmins('dashboard:updated', { data });
    }
    this.logger.log(
      `dashboard:updated → ${managerId ? `manager:${managerId}` : 'admins'}`,
    );
  }

  emitCommissionUpdate(managerId: string, commissionData: unknown): void {
    this.emitToManager(managerId, 'commission:updated', {
      data: commissionData,
      managerId,
    });
    this.emitToAdmins('commission:updated', {
      data: commissionData,
      managerId,
    });
    this.logger.log(`commission:updated → manager:${managerId}`);
  }

  emitStockAlert(managerId: string, alertData: unknown): void {
    this.emitToManager(managerId, 'stock:alert', {
      data: alertData,
      managerId,
    });
    this.emitToAdmins('stock:alert', { data: alertData, managerId });
    this.logger.log(`stock:alert → manager:${managerId}`);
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
    try {
      const user = this.getRequiredUser(client);
      const managerId =
        user.role === UserRole.MANAGER ? user.managerProfileId : data.managerId;

      if (!managerId) throw new Error('Manager ID requis');

      const commissions = await this.analyticsService.getAllCommissions(
        managerId,
        user as any,
      );
      return { success: true, data: commissions };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  @SubscribeMessage('getCommissions')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async getCommissions(
    @MessageBody() payload: { managerId?: string; status?: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);

    if (user.role === UserRole.MANAGER) {
      return this.analyticsService.getAllCommissions(user.id, user as any);
    }
    return this.analyticsService.getAllCommissions(
      payload?.managerId,
      user as any,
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
