// analytics.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { UseGuards, Logger, UnauthorizedException } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { Socket, Server } from 'socket.io';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { FixedInterval } from './analytics.period.helper';

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    managerProfileId?: string;
  };
}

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
export class AnalyticsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(AnalyticsGateway.name);

  constructor(private readonly analyticsService: AnalyticsService) {}

  // ==========================================================================
  // CONNEXION / DÉCONNEXION - Rejoindre les rooms automatiquement
  // ==========================================================================

  handleConnection(client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      this.logger.warn(`Client ${client.id} disconnected - no user found`);
      client.disconnect();
      return;
    }

    // Admin rejoint la room globale
    if (user.role === UserRole.ADMIN) {
      void client.join('admins');
      this.logger.log(`Admin ${user.id} joined admins room`);
    }

    // Manager rejoint sa room personnelle
    if (user.role === UserRole.MANAGER && user.managerProfileId) {
      void client.join(`manager:${user.managerProfileId}`);
      this.logger.log(
        `Manager ${user.id} joined manager:${user.managerProfileId} room`,
      );
    }

    this.logger.log(
      `Client connected: ${client.id} - User: ${user.id} (${user.role})`,
    );
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    this.logger.log(
      `Client disconnected: ${client.id} - User: ${user?.id ?? 'unknown'}`,
    );
  }

  // ==========================================================================
  // MÉTHODES D'ÉMISSION TEMPS RÉEL
  // ==========================================================================

  /**
   * Émettre une mise à jour du dashboard en temps réel
   * @param managerId - Si null, émission globale (admin). Sinon, émission au manager spécifique
   * @param data - Données partielles du dashboard à mettre à jour
   */
  emitDashboardUpdate(managerId: string | null, data: Partial<unknown>): void {
    if (managerId) {
      this.server.to(`manager:${managerId}`).emit('dashboard:updated', {
        data,
        managerId,
        timestamp: new Date(),
      });
      this.logger.log(`Dashboard update emitted to manager:${managerId}`);
    } else {
      this.server.to('admins').emit('dashboard:updated', {
        data,
        timestamp: new Date(),
      });
      this.logger.log('Dashboard update emitted to admins room');
    }
  }

  /**
   * Émettre une mise à jour des commissions
   */
  emitCommissionUpdate(managerId: string, commissionData: unknown): void {
    this.server.to(`manager:${managerId}`).emit('commission:updated', {
      data: commissionData,
      managerId,
      timestamp: new Date(),
    });
    this.server.to('admins').emit('commission:updated', {
      data: commissionData,
      managerId,
      timestamp: new Date(),
    });
    this.logger.log(`Commission update emitted for manager ${managerId}`);
  }

  /**
   * Émettre une alerte stock temps réel
   */
  emitStockAlert(managerId: string, alertData: unknown): void {
    this.server.to(`manager:${managerId}`).emit('stock:alert', {
      data: alertData,
      managerId,
      timestamp: new Date(),
    });
    this.server.to('admins').emit('stock:alert', {
      data: alertData,
      managerId,
      timestamp: new Date(),
    });
    this.logger.log(`Stock alert emitted for manager ${managerId}`);
  }

  // ==========================================================================
  // MESSAGE HANDLERS
  // ==========================================================================

  @SubscribeMessage('getDashboardStats')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async getDashboardStats(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (user?.role === UserRole.MANAGER && user.managerProfileId) {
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
    const user = this.getUserFromSocket(client);

    // Vérifier les droits
    if (
      user?.role === UserRole.MANAGER &&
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

  // analytics.gateway.ts (extrait corrigé)
  @SubscribeMessage('getManagerCommissions')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetManagerCommissions(
    @MessageBody() data: { managerId?: string; period?: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const user = this.getUserFromSocket(client);

      // Si c'est un manager, force son propre ID (managerProfileId, pas user.id)
      const managerId =
        user?.role === UserRole.MANAGER
          ? user.managerProfileId
          : data.managerId;

      if (!managerId) {
        throw new Error('Manager ID requis');
      }

      // Correction : utiliser getAllCommissions au lieu de getManagerCommissions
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
    const user = this.getUserFromSocket(client);

    if (user?.role === UserRole.MANAGER) {
      return this.analyticsService.getAllCommissions(
        user.managerProfileId,
        user as any,
      );
    }

    return this.analyticsService.getAllCommissions(
      payload?.managerId,
      user as any,
    );
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket): void {
    client.emit('pong');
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
    const user = this.getUserFromSocket(client);

    if (
      user?.role === UserRole.MANAGER &&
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

  // ==========================================================================
  // UTILITAIRES
  // ==========================================================================

  private getUserFromSocket(client: AuthenticatedSocket): {
    id: string;
    email: string;
    role: UserRole;
    managerProfileId?: string;
  } | null {
    return client.user ?? null;
  }
}
