// company.gateway.ts
// ============================================================================
// COMPANY GATEWAY — étend BaseGateway
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { CompanyService } from './company.service';
import { UpdateCompanyDto, CompanyQueryDto } from './dto';
import { UserRole } from '@prisma/client';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import {
  AppEventsService,
  CompanyRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';

@WebSocketGateway({
  namespace: '/companies',
  cors: { origin: process.env['FRONTEND_URL'], credentials: true },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class CompanyGateway extends baseGateway.BaseGateway {
  constructor(
    private readonly companyService: CompanyService,
    appEvents: AppEventsService,
  ) {
    super(
      {
        namespace: '/companies',
        verboseLogging: process.env['NODE_ENV'] === 'development',
        autoRooms: {
          [UserRole.MANAGER]: ['manager-companies'],
          [UserRole.ADMIN]: ['admin-companies'],
        },
      },
      appEvents,
    );
  }

  // ==========================================================================
  // IMPLÉMENTATION DE L'ABSTRACTION - GESTION DES ÉVÉNEMENTS MÉTIER
  // ==========================================================================

  protected override onCompanyEvent(event: CompanyRealtimeEvent): void {
    this.logger.debug(`Received company event: ${event.type}`);

    switch (event.type) {
      case 'company:updated':
        this.handleCompanyUpdated(event);
        break;
      case 'company:deactivated':
        this.handleCompanyDeactivated(event);
        break;
      case 'company:reactivated':
        this.handleCompanyReactivated(event);
        break;
      case 'company:deleted':
        this.handleCompanyDeleted(event);
        break;
      default:
        this.logger.warn(`Unknown company event type: ${(event as any).type}`);
    }
  }

  // ==========================================================================
  // HANDLERS SPÉCIFIQUES - UTILISENT LES MÉTHODES DE BaseGateway
  // ==========================================================================

  private handleCompanyUpdated(
    event: Extract<CompanyRealtimeEvent, { type: 'company:updated' }>,
  ): void {
    this.emitToManager(event.companyId, 'company:updated', {
      companyId: event.companyId,
      triggeredBy: event.triggeredBy,
      timestamp: new Date().toISOString(),
    });

    this.emitToAdmins('company:updated', {
      companyId: event.companyId,
      triggeredBy: event.triggeredBy,
      timestamp: new Date().toISOString(),
    });
  }

  private handleCompanyDeactivated(
    event: Extract<CompanyRealtimeEvent, { type: 'company:deactivated' }>,
  ): void {
    this.emitToManager(event.companyId, 'company:deactivated', {
      companyId: event.companyId,
      deactivatedBy: event.deactivatedBy,
      reason: event.reason,
      triggeredBy: event.triggeredBy,
      timestamp: new Date().toISOString(),
    });

    this.emitToAdmins('company:deactivated', {
      companyId: event.companyId,
      deactivatedBy: event.deactivatedBy,
      reason: event.reason,
      triggeredBy: event.triggeredBy,
      timestamp: new Date().toISOString(),
    });

    // Déconnecter le manager concerné
    this.disconnectManagerSockets(
      event.companyId,
      `Entreprise désactivée par ${event.deactivatedBy}`,
    );
  }

  private handleCompanyReactivated(
    event: Extract<CompanyRealtimeEvent, { type: 'company:reactivated' }>,
  ): void {
    this.emitToManager(event.companyId, 'company:reactivated', {
      companyId: event.companyId,
      adminId: event.adminId,
      triggeredBy: event.triggeredBy,
      timestamp: new Date().toISOString(),
    });

    this.emitToAdmins('company:reactivated', {
      companyId: event.companyId,
      adminId: event.adminId,
      triggeredBy: event.triggeredBy,
      timestamp: new Date().toISOString(),
    });
  }

  private handleCompanyDeleted(
    event: Extract<CompanyRealtimeEvent, { type: 'company:deleted' }>,
  ): void {
    this.emitToAdmins('company:deleted', {
      companyId: event.companyId,
      triggeredBy: event.triggeredBy,
      timestamp: new Date().toISOString(),
    });

    // Force-disconnect le manager dont l'entreprise a été supprimée
    this.disconnectManagerSockets(event.companyId, 'Entreprise supprimée');
  }

  // ==========================================================================
  // SURCHARGE POUR LA GESTION DES ROOMS
  // ==========================================================================

  protected override async joinUserRooms(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'],
  ): Promise<void> {
    // Appeler la méthode parente pour les rooms de base
    await super.joinUserRooms(socket, user);

    // Pour les managers sans managerProfileId dans le token, on le résout via le service
    if (user.role === UserRole.MANAGER && !user.managerProfileId) {
      const profile = await this.companyService.findByUserId(user.id);
      if (profile) {
        await socket.join(`company:${profile.id}`);
        await socket.join(`manager:${profile.id}`);
        this.logger.log(`Manager ${user.id} assigné à company:${profile.id}`);
      }
    }
  }

  // ==========================================================================
  // MESSAGE HANDLERS - ADMIN
  // ==========================================================================

  @SubscribeMessage('companies:find_all')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleFindAll(@MessageBody() query: CompanyQueryDto) {
    return this.companyService.findAll(query);
  }

  @SubscribeMessage('companies:find_one')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleFindOne(@MessageBody() id: string) {
    return this.companyService.findOne(id);
  }

  @SubscribeMessage('companies:update')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleUpdate(
    @MessageBody() payload: { id: string; dto: UpdateCompanyDto },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.companyService.update(
      payload.id,
      payload.dto,
      user.id,
      UserRole.ADMIN,
    );
  }

  @SubscribeMessage('companies:deactivate')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleDeactivate(
    @MessageBody() payload: { id: string; reason?: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.companyService.deactivateCompanyByAdmin(
      payload.id,
      user.id,
      payload.reason,
    );
  }

  @SubscribeMessage('companies:activate')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleActivate(
    @MessageBody() id: string,
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.companyService.reactivateCompany(id, user.id);
  }

  // ==========================================================================
  // MESSAGE HANDLERS - MANAGER
  // ==========================================================================

  @SubscribeMessage('companies:find_my_company')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async handleFindMyCompany(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.companyService.findByUserId(user.id);
  }

  @SubscribeMessage('companies:deactivate_my_company')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async handleDeactivateMyCompany(
    @MessageBody() payload: { reason?: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.companyService.deactivateCompanyByManager(
      user.id,
      payload.reason,
    );
  }

  @SubscribeMessage('companies:get_my_stats')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async handleGetMyStats(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    const company = await this.companyService.findByUserId(user.id);
    if (!company) throw new Error('Société non trouvée');
    return this.companyService.getStats(company.id);
  }

  // ==========================================================================
  // MESSAGE HANDLERS - UTILITAIRES
  // ==========================================================================

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', { timestamp: new Date().toISOString() });
  }

  // ==========================================================================
  // SURCHARGE DE sendInitialData
  // ==========================================================================

  protected override async sendInitialData(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'] | null,
  ): Promise<void> {
    if (!user) return;

    socket.emit('connected', {
      namespace: this.config.namespace,
      userId: user.id,
      role: user.role,
      timestamp: new Date().toISOString(),
    });

    // Pour les managers, envoyer leurs infos société
    if (user.role === UserRole.MANAGER) {
      try {
        const company = await this.companyService.findByUserId(user.id);
        if (company) {
          socket.emit('initial:company', { company });
          this.logger.debug(`Sent initial company to manager ${user.id}`);
        }
      } catch (error) {
        this.logger.error(
          `Failed to send initial company to manager ${user.id}:`,
          error,
        );
      }
    }
  }
}
