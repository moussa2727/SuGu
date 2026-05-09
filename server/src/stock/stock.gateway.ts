// ============================================================================
// STOCK GATEWAY - CORRECTION DU TYPE alertFrequency
// ============================================================================

import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards, UnauthorizedException } from '@nestjs/common';
import { StockService } from './stock.service';
import { UserRole, AlertFrequency } from '@prisma/client'; // ✅ Importer AlertFrequency
import { Subscription } from 'rxjs';
import { AppEventsService } from '@/common/events/app-events.service';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    managerProfileId?: string;
  };
}

@WebSocketGateway({
  namespace: 'stock',
  cors: {
    origin: process.env['FRONTEND_URL'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtGuard, RolesGuard)
export class StockGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(StockGateway.name);
  private stockSub?: Subscription;
  private companySub?: Subscription;

  constructor(
    private readonly stockService: StockService,
    private readonly appEvents: AppEventsService,
  ) {}

  afterInit() {
    this.logger.log('Stock WebSocket Gateway initialized');

    this.stockSub?.unsubscribe();
    this.stockSub = this.appEvents.stock$.subscribe((evt) => {
      switch (evt.type) {
        case 'stock:alert':
          this.emitStockAlert(evt.alert, evt.managerId);
          break;
        case 'stock:movement':
          this.emitStockMovement(evt.movement, evt.productId, evt.managerId);
          break;
        case 'stock:update':
          this.emitStockUpdate(evt.productId, evt.newStock, evt.managerId);
          break;
        case 'stock:outage':
          this.emitStockOutage(evt.productId, evt.managerId);
          break;
      }
    });

    this.companySub?.unsubscribe();
    this.companySub = this.appEvents.company$.subscribe((evt) => {
      if (evt.type === 'company:deleted' && evt.companyId) {
        this.disconnectManagerSockets(evt.companyId);
      }
    });
  }

  handleConnection(client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      this.logger.warn(`Client non authentifié déconnecté: ${client.id}`);
      client.disconnect();
      return;
    }

    if (user.role === UserRole.ADMIN) {
      void client.join('admins');
    }
    
    if (user.managerProfileId) {
      void client.join(`manager:${user.managerProfileId}`);
    }

    this.logger.log(`Client connecté: ${client.id} (User: ${user.id}, Role: ${user.role})`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    this.logger.log(`Client déconnecté: ${user?.id ?? client.id}`);
  }

  private getUserFromSocket(
    client: AuthenticatedSocket,
  ): { id: string; email: string; role: UserRole; managerProfileId?: string } | null {
    return client.user ?? null;
  }

  // ==========================================================================
  // SUBSCRIBE MESSAGES
  // ==========================================================================

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket): void {
    client.emit('pong');
  }

  @SubscribeMessage('getStockAlerts')
  @Roles(UserRole.MANAGER)
  async handleGetStockAlerts(
    @MessageBody() query: { isResolved?: boolean; page?: number; limit?: number },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const alerts = await this.stockService.getStockAlerts(
      user.managerProfileId,
      { isResolved: query?.isResolved, page: query?.page || 1, limit: query?.limit || 20 }
    );
    
    client.emit('stock:alerts', { alerts, timestamp: new Date() });
    return alerts;
  }

  @SubscribeMessage('getAllStockAlerts')
  @Roles(UserRole.ADMIN)
  async handleGetAllStockAlerts(
    @MessageBody() query: { isResolved?: boolean; page?: number; limit?: number },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const alerts = await this.stockService.getStockAlerts(
      undefined,
      { isResolved: query?.isResolved, page: query?.page || 1, limit: query?.limit || 20 }
    );
    
    client.emit('stock:all_alerts', { alerts, timestamp: new Date() });
    return alerts;
  }

  @SubscribeMessage('getStockStats')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetStockStats(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const managerProfileId = user.role === UserRole.MANAGER ? user.managerProfileId : undefined;
    const stats = await this.stockService.getStockStats(managerProfileId);
    
    client.emit('stock:stats', { stats, timestamp: new Date() });
    return stats;
  }

  @SubscribeMessage('getRestockingSuggestions')
  @Roles(UserRole.MANAGER)
  async handleGetRestockingSuggestions(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const suggestions = await this.stockService.getRestockingSuggestions(user.managerProfileId);
    
    client.emit('stock:suggestions', { suggestions, timestamp: new Date() });
    return suggestions;
  }

  @SubscribeMessage('resolveAlert')
  @Roles(UserRole.MANAGER)
  async handleResolveAlert(
    @MessageBody() data: { alertId: string },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const alert = await this.stockService.resolveAlert(data.alertId, user.managerProfileId);
    
    this.server.to(`manager:${user.managerProfileId}`).emit('stock:alert_resolved', {
      alertId: data.alertId,
      timestamp: new Date()
    });
    
    client.emit('stock:alert_resolved', { alert, timestamp: new Date() });
    return { success: true, alert };
  }

  @SubscribeMessage('batchResolveAlerts')
  @Roles(UserRole.MANAGER)
  async handleBatchResolveAlerts(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const result = await this.stockService.batchResolveAlerts(user.managerProfileId);
    
    this.server.to(`manager:${user.managerProfileId}`).emit('stock:alerts_batch_resolved', {
      resolved: result.resolved,
      timestamp: new Date()
    });
    
    return result;
  }

  @SubscribeMessage('getMovementHistory')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetMovementHistory(
    @MessageBody() params: { productId?: string; type?: string; startDate?: string; endDate?: string; page?: number; limit?: number },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const managerProfileId = user.role === UserRole.MANAGER ? user.managerProfileId : undefined;
    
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
  async handleGetAlertConfig(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const config = await this.stockService.getAlertConfig(user.managerProfileId);
    return config;
  }

  // ✅ Correction: typage correct pour alertFrequency
  @SubscribeMessage('updateAlertConfig')
  @Roles(UserRole.MANAGER)
  async handleUpdateAlertConfig(
    @MessageBody() dto: { 
      enableAlerts?: boolean; 
      defaultThreshold?: number; 
      notifyEmails?: string[]; 
      alertFrequency?: AlertFrequency  // ✅ Utiliser AlertFrequency au lieu de string
    },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    // ✅ Passer le DTO typé correctement
    const config = await this.stockService.updateAlertConfig(user.managerProfileId, {
      enableAlerts: dto.enableAlerts,
      defaultThreshold: dto.defaultThreshold,
      notifyEmails: dto.notifyEmails,
      alertFrequency: dto.alertFrequency, // Maintenant du bon type
    });
    
    this.server.to(`manager:${user.managerProfileId}`).emit('stock:config_updated', {
      config,
      timestamp: new Date()
    });
    
    return config;
  }

  @SubscribeMessage('getCriticalStockView')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetCriticalStockView(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const managerProfileId = user.role === UserRole.MANAGER ? user.managerProfileId : undefined;
    const view = await this.stockService.getCriticalStockView(managerProfileId);
    
    client.emit('stock:critical_view', { ...view, timestamp: new Date() });
    return view;
  }

  @SubscribeMessage('getRollingInventory')
  @Roles(UserRole.MANAGER)
  async handleGetRollingInventory(
    @MessageBody() options: { category?: 'A' | 'B' | 'C'; limit?: number },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) throw new UnauthorizedException('Non authentifié');
    
    const inventory = await this.stockService.getRollingInventoryList(
      user.managerProfileId,
      { category: options?.category, limit: options?.limit || 20 }
    );
    
    client.emit('stock:rolling_inventory', { ...inventory, timestamp: new Date() });
    return inventory;
  }

  // ==========================================================================
  // EVENT EMITTERS
  // ==========================================================================

  emitStockAlert(alert: unknown, managerId: string): void {
    if (!this.server) return;
    const payload = { alert, managerId, timestamp: new Date() };
    this.server.to(`manager:${managerId}`).emit('stock:alert', payload);
    this.server.to('admins').emit('stock:alert', payload);
    this.logger.log(`[Stock WS] stock:alert → manager:${managerId}`);
  }

  emitStockMovement(
    movement: unknown,
    productId: string,
    managerId: string,
  ): void {
    if (!this.server) return;
    const payload = { movement, productId, managerId, timestamp: new Date() };
    this.server.to(`manager:${managerId}`).emit('stock:movement', payload);
    this.server.to('admins').emit('stock:movement', payload);
    this.logger.log(`[Stock WS] stock:movement → produit ${productId}`);
  }

  emitStockUpdate(
    productId: string,
    newStock: number,
    managerId: string,
  ): void {
    if (!this.server) return;
    const payload = { productId, newStock, managerId, timestamp: new Date() };
    this.server.to(`manager:${managerId}`).emit('stock:update', payload);
    this.server.to('admins').emit('stock:update', payload);
    this.logger.log(`[Stock WS] stock:update → produit ${productId}`);
  }

  emitStockOutage(productId: string, managerId: string): void {
    if (!this.server) return;
    const payload = { productId, managerId, timestamp: new Date() };
    this.server.to(`manager:${managerId}`).emit('stock:outage', payload);
    this.server.to('admins').emit('stock:outage', payload);
    this.logger.log(`[Stock WS] stock:outage → produit ${productId}`);
  }

  private disconnectManagerSockets(managerProfileId: string): void {
    if (!this.server) return;
    this.server.in(`manager:${managerProfileId}`).disconnectSockets(true);
    this.logger.log(
      `[Stock WS] Sockets déconnectés pour manager:${managerProfileId}`,
    );
  }

  beforeApplicationShutdown(): void {
    this.stockSub?.unsubscribe();
    this.companySub?.unsubscribe();
  }
}