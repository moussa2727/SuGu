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
import { JwtService } from '@nestjs/jwt';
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

// Shape of the JWT payload decoded by JwtService
interface JwtTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  managerProfileId?: string;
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

  constructor(
    private readonly analyticsService: AnalyticsService,
    // FIX: inject JwtService so handleConnection can verify the token directly
    // from handshake.auth.token, exactly like CategoriesGateway does.
    // WsJwtGuard only runs on @SubscribeMessage handlers, not on the connection
    // lifecycle — so client.user is always undefined at this point.
    private readonly jwtService: JwtService,
  ) {}

  // ==========================================================================
  // CONNEXION / DÉCONNEXION
  // ==========================================================================

  handleConnection(client: AuthenticatedSocket) {
    // FIX: read and verify the token directly from the handshake instead of
    // relying on client.user (which WsJwtGuard hasn't set yet at this stage).
    try {
      const token =
        (client.handshake.auth as { token?: string })?.token ||
        client.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(
          `Client ${client.id} rejected — no token in handshake`,
        );
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify<JwtTokenPayload>(token);

      // Attach user to socket so @SubscribeMessage handlers can access it
      // via getUserFromSocket() without re-decoding the token.
      client.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        managerProfileId: payload.managerProfileId,
      };
    } catch {
      this.logger.warn(
        `Client ${client.id} rejected — token verification failed`,
      );
      client.disconnect();
      return;
    }

    const user = client.user!;

    if (user.role === UserRole.ADMIN) {
      void client.join('admins');
      this.logger.log(`Admin ${user.id} joined admins room`);
    }

    if (user.role === UserRole.MANAGER && user.managerProfileId) {
      void client.join(`manager:${user.managerProfileId}`);
      this.logger.log(
        `Manager ${user.id} joined manager:${user.managerProfileId} room`,
      );
    }

    this.logger.log(
      `Client connected: ${client.id} — User: ${user.id} (${user.role})`,
    );
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    this.logger.log(
      `Client disconnected: ${client.id} — User: ${user?.id ?? 'unknown'}`,
    );
  }

  // ==========================================================================
  // MÉTHODES D'ÉMISSION TEMPS RÉEL
  // ==========================================================================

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

  @SubscribeMessage('getManagerCommissions')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetManagerCommissions(
    @MessageBody() data: { managerId?: string; period?: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const user = this.getUserFromSocket(client);

      const managerId =
        user?.role === UserRole.MANAGER
          ? user.managerProfileId
          : data.managerId;

      if (!managerId) {
        throw new Error('Manager ID requis');
      }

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