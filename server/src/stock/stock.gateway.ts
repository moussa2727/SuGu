// ============================================================================
// STOCK GATEWAY — étend BaseGateway
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { StockService } from './stock.service';
import { UserRole, AlertFrequency } from '@prisma/client';
import {
  AppEventsService,
  StockRealtimeEvent,
  CompanyRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';

@WebSocketGateway({
  namespace: '/stock',
  cors: { origin: process.env['FRONTEND_URL'], credentials: true },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtGuard, RolesGuard)
export class StockGateway extends baseGateway.BaseGateway {
  constructor(
    private readonly stockService: StockService,
    appEvents: AppEventsService,
  ) {
    super({ namespace: 'stock', verboseLogging: false }, appEvents);
  }

  // ── AppEvents handlers ─────────────────────────────────────────────────────

  protected override onStockEvent(evt: StockRealtimeEvent): void {
    switch (evt.type) {
      case 'stock:alert':
        // CORRECTION: utiliser triggeredBy comme managerId
        this.emitToManager(evt.triggeredBy, 'stock:alert', {
          alert: evt.alert,
          triggeredBy: evt.triggeredBy,
        });
        this.emitToAdmins('stock:alert', {
          alert: evt.alert,
          triggeredBy: evt.triggeredBy,
        });
        break;
      case 'stock:movement':
        // CORRECTION: utiliser triggeredBy comme managerId
        this.emitToManager(evt.triggeredBy, 'stock:movement', {
          movement: evt.movement,
          productId: evt.productId,
          triggeredBy: evt.triggeredBy,
        });
        this.emitToAdmins('stock:movement', {
          movement: evt.movement,
          productId: evt.productId,
          triggeredBy: evt.triggeredBy,
        });
        break;
      case 'stock:update':
        // CORRECTION: utiliser triggeredBy comme managerId
        this.emitToManager(evt.triggeredBy, 'stock:update', {
          productId: evt.productId,
          newStock: evt.newStock,
          oldStock: evt.oldStock,
          triggeredBy: evt.triggeredBy,
        });
        this.emitToAdmins('stock:update', {
          productId: evt.productId,
          newStock: evt.newStock,
          triggeredBy: evt.triggeredBy,
        });
        break;
      case 'stock:outage':
        // CORRECTION: utiliser triggeredBy comme managerId
        this.emitToManager(evt.triggeredBy, 'stock:outage', {
          productId: evt.productId,
          triggeredBy: evt.triggeredBy,
        });
        this.emitToAdmins('stock:outage', {
          productId: evt.productId,
          triggeredBy: evt.triggeredBy,
        });
        break;
    }
  }

  protected override onCompanyEvent(evt: CompanyRealtimeEvent): void {
    if (evt.type === 'company:deleted') {
      // BaseGateway.disconnectManagerSockets utilise server.to(`manager:${id}`).disconnectSockets()
      this.disconnectManagerSockets(evt.companyId, 'Entreprise supprimée');
    }
  }

  // ── Room assignment override ───────────────────────────────────────────────

  protected override async joinUserRooms(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'],
  ): Promise<void> {
    await super.joinUserRooms(socket, user);

    if (user.role === UserRole.MANAGER && user.managerProfileId) {
      await socket.join(`stock:manager:${user.managerProfileId}`);
    } else if (user.role === UserRole.ADMIN) {
      await socket.join('stock:admin');
    }
  }

  // ── Subscribe messages ─────────────────────────────────────────────────────

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong');
  }

  @SubscribeMessage('getStockAlerts')
  @Roles(UserRole.MANAGER)
  async handleGetStockAlerts(
    @MessageBody()
    query: { isResolved?: boolean; page?: number; limit?: number },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: user.managerProfileId peut être null, mais le service attend string | undefined
    const managerProfileId = user.managerProfileId ?? undefined;
    const alerts = await this.stockService.getStockAlerts(managerProfileId, {
      isResolved: query?.isResolved,
      page: query?.page || 1,
      limit: query?.limit || 20,
    });
    client.emit('stock:alerts', { alerts, timestamp: new Date() });
    return alerts;
  }

  @SubscribeMessage('getAllStockAlerts')
  @Roles(UserRole.ADMIN)
  async handleGetAllStockAlerts(
    @MessageBody()
    query: { isResolved?: boolean; page?: number; limit?: number },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    this.getRequiredUser(client);
    const alerts = await this.stockService.getStockAlerts(undefined, {
      isResolved: query?.isResolved,
      page: query?.page || 1,
      limit: query?.limit || 20,
    });
    client.emit('stock:all_alerts', { alerts, timestamp: new Date() });
    return alerts;
  }

  @SubscribeMessage('getStockStats')
  @Roles(UserRole.MANAGER)
  async handleGetStockStats(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId = user.managerProfileId ?? undefined;
    const stats = await this.stockService.getStockStats(managerProfileId);
    client.emit('stock:stats', { stats, timestamp: new Date() });
    return stats;
  }

  @SubscribeMessage('getRestockingSuggestions')
  @Roles(UserRole.MANAGER)
  async handleGetRestockingSuggestions(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId = user.managerProfileId ?? undefined;
    const suggestions =
      await this.stockService.getRestockingSuggestions(managerProfileId);
    client.emit('stock:suggestions', { suggestions, timestamp: new Date() });
    return suggestions;
  }

  @SubscribeMessage('resolveAlert')
  @Roles(UserRole.MANAGER)
  async handleResolveAlert(
    @MessageBody() data: { alertId: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId = user.managerProfileId ?? undefined;
    const alert = await this.stockService.resolveAlert(
      data.alertId,
      managerProfileId,
    );
    if (user.managerProfileId) {
      this.emitToManager(user.managerProfileId, 'stock:alert_resolved', {
        alertId: data.alertId,
      });
    }
    client.emit('stock:alert_resolved', { alert, timestamp: new Date() });
    return { success: true, alert };
  }

  @SubscribeMessage('batchResolveAlerts')
  @Roles(UserRole.MANAGER)
  async handleBatchResolveAlerts(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId = user.managerProfileId ?? undefined;
    const result = await this.stockService.batchResolveAlerts(managerProfileId);
    if (user.managerProfileId) {
      this.emitToManager(user.managerProfileId, 'stock:alerts_batch_resolved', {
        resolved: result.resolved,
      });
    }
    return result;
  }

  @SubscribeMessage('getMovementHistory')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetMovementHistory(
    @MessageBody()
    params: {
      productId?: string;
      type?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId =
      user.role === UserRole.MANAGER
        ? (user.managerProfileId ?? undefined)
        : undefined;
    const history = await this.stockService.getMovementHistory({
      productId: params?.productId,
      managerProfileId,
      type: params?.type as any,
      startDate: params?.startDate ? new Date(params.startDate) : undefined,
      endDate: params?.endDate ? new Date(params.endDate) : undefined,
      page: params?.page || 1,
      limit: params?.limit || 50,
    });
    client.emit('stock:history', { history, timestamp: new Date() });
    return history;
  }

  @SubscribeMessage('getAlertConfig')
  @Roles(UserRole.MANAGER)
  async handleGetAlertConfig(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId = user.managerProfileId ?? undefined;
    return this.stockService.getAlertConfig(managerProfileId);
  }

  @SubscribeMessage('updateAlertConfig')
  @Roles(UserRole.MANAGER)
  async handleUpdateAlertConfig(
    @MessageBody()
    dto: {
      enableAlerts?: boolean;
      defaultThreshold?: number;
      notifyEmails?: string[];
      alertFrequency?: AlertFrequency;
    },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: managerProfileId requis pour update, vérifier qu'il existe
    if (!user.managerProfileId) {
      throw new Error('Manager profile required');
    }
    const config = await this.stockService.updateAlertConfig(
      user.managerProfileId,
      dto,
    );
    this.emitToManager(user.managerProfileId, 'stock:config_updated', {
      config,
    });
    return config;
  }

  @SubscribeMessage('getCriticalStockView')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetCriticalStockView(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId =
      user.role === UserRole.MANAGER
        ? (user.managerProfileId ?? undefined)
        : undefined;
    const view = await this.stockService.getCriticalStockView(managerProfileId);
    client.emit('stock:critical_view', { ...view, timestamp: new Date() });
    return view;
  }

  @SubscribeMessage('getRollingInventory')
  @Roles(UserRole.MANAGER)
  async handleGetRollingInventory(
    @MessageBody() options: { category?: 'A' | 'B' | 'C'; limit?: number },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    // CORRECTION: convertir null en undefined
    const managerProfileId = user.managerProfileId ?? undefined;
    const inventory = await this.stockService.getRollingInventoryList(
      managerProfileId,
      { category: options?.category, limit: options?.limit || 20 },
    );
    client.emit('stock:rolling_inventory', {
      ...inventory,
      timestamp: new Date(),
    });
    return inventory;
  }
}
