import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { UserRole } from '@prisma/client';

// ============================================================================
// CART GATEWAY
//
// Rooms WebSocket :
//   user:{userId}    → événements du panier du client (SEULE room utilisée)
//   company:{id}     → order:created pour les managers
//
// Règle workflow : Les événements cart vont sur user:{userId} UNIQUEMENT
// Jamais sur 'admins' — l'admin n'a aucun accès au panier
//
// Événements émis :
//   cart:updated          → article ajouté, modifié, supprimé
//   cart:cleared          → panier vidé
//   cart:converted        → checkout réussi
//   cart:item_unavailable → produit désactivé (propagation depuis ProductsService)
//   cart:price_changed    → prix changé (propagation depuis ProductsService)
//   cart:stock_changed    → stock insuffisant (propagation depuis ProductsService)
//   cart:expired          → panier CLIENT expiré après 30 jours
//   order:created         → sur la room company du manager après checkout
// ============================================================================

@WebSocketGateway({
  namespace: 'cart',
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtGuard)
export class CartGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(CartGateway.name);

  // ==========================================================================
  // CONNEXION / DÉCONNEXION
  // ==========================================================================

  handleConnection(client: Socket) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      client.disconnect();
      return;
    }

    // Rejoindre la room personnelle — SEULE room pour le panier
    void client.join(`user:${user.id}`);

    // Les MANAGERS rejoignent leur company room pour recevoir order:created
    if (user.role === UserRole.MANAGER && user.managerProfileId) {
      void client.join(`company:${user.managerProfileId}`);
    }

    this.logger.log(`[Cart WS] Client connecté: ${user.id} (${user.role})`);
  }

  handleDisconnect(client: Socket) {
    const user = this.getUserFromSocket(client);
    this.logger.log(`[Cart WS] Client déconnecté: ${user?.id ?? client.id}`);
  }

  // ==========================================================================
  // HEALTH CHECK
  // ==========================================================================

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('pong');
  }

  // ==========================================================================
  // ÉMISSION D'ÉVÉNEMENTS — appelés depuis CartService
  // Règle : user:{userId} UNIQUEMENT — jamais admins
  // ==========================================================================

  /**
   * Panier mis à jour (ajout, modification, suppression d'article)
   * Cible : user:{userId} uniquement
   */
  emitCartUpdated(cart: unknown, userId: string): void {
    this.server.to(`user:${userId}`).emit('cart:updated', {
      cart,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(`[Cart WS] cart:updated → user:${userId}`);
  }

  /**
   * Panier vidé
   * Cible : user:{userId} uniquement
   */
  emitCartCleared(userId: string): void {
    this.server.to(`user:${userId}`).emit('cart:cleared', {
      userId,
      itemCount: 0,
      timestamp: new Date(),
    });
    this.logger.log(`[Cart WS] cart:cleared → user:${userId}`);
  }

  /**
   * Checkout réussi — panier converti en commande
   * Cible : user:{userId} uniquement
   */
  emitCartConverted(cart: unknown, userId: string, order: unknown): void {
    this.server.to(`user:${userId}`).emit('cart:converted', {
      cart,
      order,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(`[Cart WS] cart:converted → user:${userId}`);
  }

  /**
   * Article devenu indisponible (propagation désactivation produit)
   * Cible : user:{userId} uniquement
   */
  emitItemUnavailable(userId: string, productId: string): void {
    this.server.to(`user:${userId}`).emit('cart:item_unavailable', {
      productId,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(
      `[Cart WS] cart:item_unavailable → user:${userId} pour produit ${productId}`,
    );
  }

  /**
   * Prix d'un article modifié (propagation changement prix)
   * Cible : user:{userId} uniquement
   */
  emitPriceChanged(userId: string, productId: string): void {
    this.server.to(`user:${userId}`).emit('cart:price_changed', {
      productId,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(
      `[Cart WS] cart:price_changed → user:${userId} pour produit ${productId}`,
    );
  }

  /**
   * Stock insuffisant pour la quantité en panier
   * Cible : user:{userId} uniquement
   */
  emitStockChanged(userId: string, productId: string): void {
    this.server.to(`user:${userId}`).emit('cart:stock_changed', {
      productId,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(
      `[Cart WS] cart:stock_changed → user:${userId} pour produit ${productId}`,
    );
  }

  /**
   * Panier CLIENT expiré après 30 jours d'inactivité
   * Cible : user:{userId} uniquement
   */
  emitCartExpired(userId: string): void {
    this.server.to(`user:${userId}`).emit('cart:expired', {
      userId,
      timestamp: new Date(),
    });
    this.logger.log(`[Cart WS] cart:expired → user:${userId}`);
  }

  /**
   * Nouvelle commande créée — émettre sur la room company du manager
   * Cible : company:{managerProfileId}
   */
  emitOrderCreated(
    orderId: string,
    orderNumber: string,
    managerProfileId: string,
  ): void {
    this.server.to(`company:${managerProfileId}`).emit('order:created', {
      orderId,
      orderNumber,
      managerProfileId,
      timestamp: new Date(),
    });
    this.logger.log(`[Cart WS] order:created → company:${managerProfileId}`);
  }

  // ==========================================================================
  // UTILITAIRES
  // ==========================================================================

  private getUserFromSocket(
    client: Socket,
  ): { id: string; role: UserRole; managerProfileId?: string } | null {
    const user = (
      client as unknown as {
        user?: { id: string; role: UserRole; managerProfileId?: string };
      }
    ).user;
    return user ?? null;
  }
}
