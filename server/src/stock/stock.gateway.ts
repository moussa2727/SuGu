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
import { AppEventsService } from '@/common/events/app-events.service';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: UserRole;
  managerProfileId?: string;
}

@WebSocketGateway({
  namespace: 'stock',
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class StockGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(StockGateway.name);
  private realtimeSub?: Subscription;

  constructor(
    private readonly stockService: StockService,
    private readonly appEvents: AppEventsService,
  ) {}

  afterInit(_server: Server) {
    this.logger.log('Stock WebSocket Gateway initialized');

    this.realtimeSub?.unsubscribe();
    this.realtimeSub = this.appEvents.stock$.subscribe((evt) => {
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
  }

  handleConnection(client: AuthenticatedSocket) {
    this.logger.log(`Client connected to stock namespace: ${client.id}`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected from stock namespace: ${client.id}`);
  }

  /**
   * Émettre une alerte de stock bas
   */
  emitStockAlert(alert: unknown, managerId: string): void {
    if (!this.server) return;
    // Envoyer au manager concerné
    this.server.to(`manager:${managerId}`).emit('stock:alert', {
      alert,
      managerId,
      timestamp: new Date(),
    });

    // Envoyer à tous les admins
    this.server.to('admins').emit('stock:alert', {
      alert,
      managerId,
      timestamp: new Date(),
    });

    this.logger.log(`WebSocket émis: stock:alert pour manager ${managerId}`);
  }

  /**
   * Émettre un mouvement de stock
   */
  emitStockMovement(
    movement: unknown,
    productId: string,
    managerId: string,
  ): void {
    if (!this.server) return;
    // Envoyer au manager concerné
    this.server.to(`manager:${managerId}`).emit('stock:movement', {
      movement,
      productId,
      managerId,
      timestamp: new Date(),
    });

    // Envoyer à tous les admins
    this.server.to('admins').emit('stock:movement', {
      movement,
      productId,
      managerId,
      timestamp: new Date(),
    });

    this.logger.log(`WebSocket émis: stock:movement pour produit ${productId}`);
  }

  /**
   * Émettre une mise à jour de niveau de stock
   */
  emitStockUpdate(
    productId: string,
    newStock: number,
    managerId: string,
  ): void {
    if (!this.server) return;
    // Envoyer au manager concerné
    this.server.to(`manager:${managerId}`).emit('stock:update', {
      productId,
      newStock,
      managerId,
      timestamp: new Date(),
    });

    // Envoyer à tous les admins
    this.server.to('admins').emit('stock:update', {
      productId,
      newStock,
      managerId,
      timestamp: new Date(),
    });

    this.logger.log(`WebSocket émis: stock:update pour produit ${productId}`);
  }

  /**
   * Émettre une rupture de stock
   */
  emitStockOutage(productId: string, managerId: string): void {
    if (!this.server) return;
    // Envoyer au manager concerné
    this.server.to(`manager:${managerId}`).emit('stock:outage', {
      productId,
      managerId,
      timestamp: new Date(),
    });

    // Envoyer à tous les admins
    this.server.to('admins').emit('stock:outage', {
      productId,
      managerId,
      timestamp: new Date(),
    });

    this.logger.log(`WebSocket émis: stock:outage pour produit ${productId}`);
  }
}
