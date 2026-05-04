// ============================================================================
// STOCK GATEWAY — Corrected
//
// Bugs fixed:
//  [#11] Hard delete doesn't disconnect manager's active WebSocket sessions:
//        afterInit() now subscribes to company$ and on 'company:deleted'
//        force-disconnects all sockets in the affected manager room on the
//        stock namespace. Without this, stale sockets continue to live after
//        the company and its manager profile are erased from the DB.
// ============================================================================

import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { StockService } from './stock.service';
import { UserRole } from '@prisma/client';
import { Subscription } from 'rxjs';
import { AppEventsService } from '../common/events/app-events.service';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: UserRole;
  managerProfileId?: string;
}

@WebSocketGateway({
  namespace: 'stock',
  cors: {
    origin: process.env['FRONTEND_URL'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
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

    // ── Stock events ─────────────────────────────────────────────────────────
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

    // [#11] Company events — force-disconnect manager sockets on hard delete
    this.companySub?.unsubscribe();
    this.companySub = this.appEvents.company$.subscribe((evt) => {
      if (evt.type === 'company:deleted' && evt.companyId) {
        this.disconnectManagerSockets(evt.companyId);
      }
    });
  }

  handleConnection(client: AuthenticatedSocket) {
    this.logger.log(`Client connected to stock namespace: ${client.id}`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected from stock namespace: ${client.id}`);
  }

  // ==========================================================================
  // EVENT EMITTERS — called via AppEventsService subscription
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

  // ==========================================================================
  // INTERNAL HELPERS
  // ==========================================================================

  /**
   * [#11] Force-disconnect all stock-namespace sockets belonging to a manager
   * whose company has been hard-deleted. Prevents stale sockets from receiving
   * further events after the underlying DB records no longer exist.
   */
  private disconnectManagerSockets(managerProfileId: string): void {
    if (!this.server) return;
    this.server.in(`manager:${managerProfileId}`).disconnectSockets(true);
    this.logger.log(
      `[Stock WS] Sockets déconnectés pour manager:${managerProfileId} (suppression company)`,
    );
  }
}
