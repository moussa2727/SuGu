// ============================================================================
// COMPANY GATEWAY — Corrected
//
// Changes vs original:
//  [CG1] handleDisconnect: getUserFromSocket returns null safely — no crash.
//  [CG2] Subscribes to company:deleted event to force-disconnect the manager's
//        active WebSocket connection. Addresses the gap where remove() in the
//        service deletes DB sessions/tokens but leaves the WS connection open.
//  [CG3] AppEventsService injected via global AppEventsModule (not provided
//        directly in this module).
//  [CG4] CompanyGateway NOT exported from CompanyModule — other modules use
//        AppEventsService via the event bus instead.
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { UseGuards, Logger } from '@nestjs/common';
import { CompanyService } from './company.service';
import { Socket, Server } from 'socket.io';
import { UpdateCompanyDto, CompanyQueryDto } from './dto';
import { UserRole } from '@prisma/client';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Subscription } from 'rxjs';
import { AppEventsService } from '../common/events/app-events.service';

@WebSocketGateway({
  namespace: '/companies',
  cors: { origin: process.env['FRONTEND_URL'], credentials: true },
})
@UseGuards(WsJwtGuard)
export class CompanyGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(CompanyGateway.name);
  private realtimeSub?: Subscription;

  constructor(
    private readonly companyService: CompanyService,
    private readonly appEvents: AppEventsService,
  ) {}

  afterInit() {
    this.realtimeSub?.unsubscribe();
    this.realtimeSub = this.appEvents.company$.subscribe((evt) => {
      switch (evt.type) {
        case 'company:updated':
          this.emitCompanyUpdated(evt.companyId, evt.managerUserId);
          break;
        case 'company:deactivated':
          this.emitCompanyDeactivated(
            evt.companyId,
            evt.managerUserId,
            evt.deactivatedBy,
            evt.reason,
          );
          break;
        case 'company:reactivated':
          this.emitCompanyReactivated(
            evt.companyId,
            evt.managerUserId,
            evt.adminId,
          );
          break;
        case 'company:deleted':
          this.emitCompanyDeleted(evt.companyId);
          // [CG2] Force-disconnect the manager's active WebSocket connections
          // so stale sockets do not keep receiving events after hard delete.
          this.disconnectManagerSockets(evt.companyId);
          break;
      }
    });
  }

  // ==========================================================================
  // CONNECTION / DISCONNECTION
  // ==========================================================================

  async handleConnection(client: Socket) {
    try {
      const user = this.getUserFromSocket(client);
      if (!user) {
        client.disconnect();
        return;
      }

      if (user.role === UserRole.ADMIN) {
        void client.join('admins');
      }

      if (user.role === UserRole.MANAGER) {
        const profile = await this.companyService.findByUserId(user.id);
        if (profile) {
          void client.join(`company:${profile.id}`);
          this.logger.log(`Manager ${user.id} assigné à company:${profile.id}`);
        }
      }

      this.logger.log(
        `[Companies WS] Client connecté: ${user.id} (${user.role})`,
      );
    } catch (error) {
      this.logger.error(
        `[Companies WS] Erreur lors de la connexion du client ${client.id}:`,
        error instanceof Error ? error.message : String(error),
      );
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    // [CG1] getUserFromSocket returns null safely — no crash on unauthenticated
    // clients that disconnect before authentication completes.
    const user = this.getUserFromSocket(client);
    this.logger.log(
      `[Companies WS] Client déconnecté: ${user?.id ?? client.id}`,
    );
  }

  // ==========================================================================
  // WS ACTIONS — ADMIN only
  // ==========================================================================

  @SubscribeMessage('companies:find_all')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAll(@MessageBody() query: CompanyQueryDto) {
    return this.companyService.findAll(query);
  }

  @SubscribeMessage('companies:find_one')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async findOne(@MessageBody() id: string) {
    return this.companyService.findOne(id);
  }

  @SubscribeMessage('companies:update')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @MessageBody() payload: { id: string; dto: UpdateCompanyDto },
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    return this.companyService.update(
      payload.id,
      payload.dto,
      user!.id,
      UserRole.ADMIN,
    );
  }

  @SubscribeMessage('companies:deactivate')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async deactivate(
    @MessageBody() payload: { id: string; reason?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    return this.companyService.deactivateCompanyByAdmin(
      payload.id,
      user!.id,
      payload.reason,
    );
  }

  @SubscribeMessage('companies:activate')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async activate(@MessageBody() id: string, @ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    return this.companyService.reactivateCompany(id, user!.id);
  }

  // ==========================================================================
  // WS ACTIONS — MANAGER only
  // ==========================================================================

  @SubscribeMessage('companies:find_my_company')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async findMyCompany(@ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    return this.companyService.findByUserId(user!.id);
  }

  // ==========================================================================
  // HEALTH CHECK
  // ==========================================================================

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('pong');
  }

  // ==========================================================================
  // EVENT EMITTERS — called via AppEventsService subscription
  // ==========================================================================

  emitCompanyCreated(companyId: string, managerUserId: string): void {
    if (!this.server) return;
    this.server.to('admins').emit('company:created', {
      companyId,
      managerUserId,
      timestamp: new Date(),
    });
    this.logger.log(`[Companies WS] company:created émis — ${companyId}`);
  }

  emitCompanyUpdated(companyId: string, managerUserId: string): void {
    if (!this.server) return;
    const payload = { companyId, managerUserId, timestamp: new Date() };
    this.server.to(`company:${companyId}`).emit('company:updated', payload);
    this.server.to('admins').emit('company:updated', payload);
    this.logger.log(`[Companies WS] company:updated émis — ${companyId}`);
  }

  emitCompanyDeactivated(
    companyId: string,
    managerUserId: string,
    deactivatedBy: string,
    reason?: string,
  ): void {
    if (!this.server) return;
    const payload = {
      companyId,
      managerUserId,
      deactivatedBy,
      reason,
      timestamp: new Date(),
    };
    this.server.to(`company:${companyId}`).emit('company:deactivated', payload);
    this.server.to('admins').emit('company:deactivated', payload);
    this.logger.log(`[Companies WS] company:deactivated émis — ${companyId}`);
  }

  emitCompanyReactivated(
    companyId: string,
    managerUserId: string,
    adminId: string,
  ): void {
    if (!this.server) return;
    const payload = {
      companyId,
      managerUserId,
      adminId,
      timestamp: new Date(),
    };
    this.server.to(`company:${companyId}`).emit('company:reactivated', payload);
    this.server.to('admins').emit('company:reactivated', payload);
    this.logger.log(`[Companies WS] company:reactivated émis — ${companyId}`);
  }

  emitCompanyDeleted(companyId: string): void {
    if (!this.server) return;
    this.server.to('admins').emit('company:deleted', {
      companyId,
      timestamp: new Date(),
    });
    this.logger.log(`[Companies WS] company:deleted émis — ${companyId}`);
  }

  /**
   * [CG2] Force-disconnect all sockets in the company room after hard delete.
   * This ensures that a manager's WebSocket connections become invalid as soon
   * as the company is permanently removed from the database.
   */
  private disconnectManagerSockets(companyId: string): void {
    if (!this.server) return;
    const room = `company:${companyId}`;
    this.server.in(room).disconnectSockets(true);
    this.logger.log(
      `[Companies WS] Sockets déconnectés pour company:${companyId} (suppression)`,
    );
  }

  // ==========================================================================
  // UTILITIES
  // ==========================================================================

  private getUserFromSocket(
    client: Socket,
  ): { id: string; email: string; role: UserRole } | null {
    const user = (
      client as unknown as {
        user?: { id: string; email: string; role: UserRole };
      }
    ).user;
    return user ?? null;
  }
}
