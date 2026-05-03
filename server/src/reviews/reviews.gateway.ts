// ============================================================================
// REVIEWS GATEWAY - WebSocket Gateway for Reviews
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
import { Server, Socket } from 'socket.io';
import { UserRole } from '@prisma/client';
import { Subscription } from 'rxjs';

// Services
import { ReviewsService } from './reviews.service';

// DTOs
import { CreateReviewDto, UpdateReviewDto } from './dto';

// Guards
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { AppEventsService } from '@/common/events/app-events.service';

// ============================================================================
// REVIEWS GATEWAY
//
// Rooms WebSocket :
//   product:{productId}          → abonnement public aux avis d'un produit
//   user:{userId}                → événements personnels du client
//   company:{managerProfileId}   → événements manager (notes company)
//   admins                       → événements admin (tous les avis)
//
// Événements émis par le serveur :
//   review:created    → product:{productId} + admins + company:{managerProfileId}
//   review:updated    → product:{productId} + admins + company:{managerProfileId}
//   review:deleted    → product:{productId} + admins + company:{managerProfileId}
//   rating:updated    → product:{productId} + admins
//   company:rating_updated → company:{managerProfileId} + admins
//
// Règles WS :
//   - createReview : CLIENT uniquement (le service valide le rôle)
//   - updateReview / removeReview : CLIENT (son avis) ou ADMIN
//   - MANAGER : lecture seule — rejoint sa company room pour rating:updated
//   - Admin : rejoint la room admins pour tout recevoir
// ============================================================================

@WebSocketGateway({
  namespace: '/reviews',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
@UseGuards(WsJwtGuard)
export class ReviewsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(ReviewsGateway.name);
  private realtimeSub?: Subscription;

  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly appEvents: AppEventsService,
  ) {}

  afterInit() {
    // Brancher les événements métier (service) -> websocket (gateway)
    this.realtimeSub?.unsubscribe();
    this.realtimeSub = this.appEvents.reviews$.subscribe((evt) => {
      switch (evt.type) {
        case 'review:created':
          this.emitReviewCreated(
            evt.review,
            evt.productId,
            evt.managerProfileId,
          );
          break;
        case 'review:updated':
          this.emitReviewUpdated(
            evt.review,
            evt.productId,
            evt.managerProfileId,
          );
          break;
        case 'review:deleted':
          this.emitReviewDeleted(
            evt.reviewId,
            evt.productId,
            evt.managerProfileId,
          );
          break;
        case 'rating:updated':
          this.emitRatingUpdated(evt.productId, evt.ratingData);
          break;
        case 'company:rating_updated':
          this.emitCompanyRatingUpdated(evt.managerProfileId, evt.ratingData);
          break;
      }
    });
  }

  // ==========================================================================
  // CONNEXION / DÉCONNEXION
  // ==========================================================================

  handleConnection(client: Socket) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      client.disconnect();
      return;
    }

    // Room personnelle de l'utilisateur
    void client.join(`user:${user.id}`);

    // Room admin globale
    if (user.role === UserRole.ADMIN) {
      void client.join('admins');
    }

    this.logger.log(`[Reviews WS] Client connecté: ${user.id} (${user.role})`);
  }

  handleDisconnect(client: Socket) {
    const user = this.getUserFromSocket(client);
    this.logger.log(`[Reviews WS] Client déconnecté: ${user?.id ?? client.id}`);
  }

  // ==========================================================================
  // SOUSCRIPTION AUX ROOMS PRODUIT
  // ==========================================================================

  /**
   * Rejoindre la room d'un produit pour recevoir les événements d'avis
   * Accessible à tous les rôles authentifiés
   */
  @SubscribeMessage('reviews:join_product')
  joinProductRoom(
    @MessageBody() productId: string,
    @ConnectedSocket() client: Socket,
  ): { success: boolean } {
    const user = this.getUserFromSocket(client);
    void client.join(`product:${productId}`);
    this.logger.log(`[Reviews WS] ${user?.id} rejoint product:${productId}`);
    return { success: true };
  }

  /**
   * Quitter la room d'un produit
   */
  @SubscribeMessage('reviews:leave_product')
  leaveProductRoom(
    @MessageBody() productId: string,
    @ConnectedSocket() client: Socket,
  ): { success: boolean } {
    void client.leave(`product:${productId}`);
    return { success: true };
  }

  /**
   * MANAGER rejoint sa company room pour recevoir les mises à jour de notes
   */
  @SubscribeMessage('reviews:join_company')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  joinCompanyRoom(
    @MessageBody() managerProfileId: string,
    @ConnectedSocket() client: Socket,
  ): { success: boolean } {
    const user = this.getUserFromSocket(client);
    void client.join(`company:${managerProfileId}`);
    this.logger.log(
      `[Reviews WS] Manager ${user?.id} rejoint company:${managerProfileId}`,
    );
    return { success: true };
  }

  // ==========================================================================
  // ACTIONS WS — miroir du controller REST
  // ==========================================================================

  /**
   * Créer un avis via WebSocket — CLIENT uniquement
   * Le service valide le rôle CLIENT explicitement
   */
  @SubscribeMessage('reviews:create')
  async create(
    @MessageBody() dto: CreateReviewDto,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      throw new Error('User not found');
    }
    // Le service rejette les non-CLIENT
    return this.reviewsService.create(dto, user.id, user.role as UserRole);
  }

  /**
   * Modifier un avis via WebSocket — CLIENT (son avis) ou ADMIN
   */
  @SubscribeMessage('reviews:update')
  async update(
    @MessageBody() payload: { id: string; dto: UpdateReviewDto },
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      throw new Error('User not found');
    }
    return this.reviewsService.update(
      payload.id,
      payload.dto,
      user.id,
      user.role as UserRole,
    );
  }

  /**
   * Supprimer un avis via WebSocket — CLIENT (son avis) ou ADMIN
   */
  @SubscribeMessage('reviews:remove')
  async remove(
    @MessageBody() reviewId: string,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      throw new Error('User not found');
    }
    await this.reviewsService.remove(reviewId, user.id, user.role as UserRole);
    return { success: true, message: 'Avis supprimé' };
  }

  /**
   * Toggle like sur un avis via WebSocket — authentifié, pas son propre avis
   */
  @SubscribeMessage('reviews:toggle_like')
  async toggleLike(
    @MessageBody() reviewId: string,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    if (!user) {
      throw new Error('User not authenticated');
    }
    return this.reviewsService.toggleLike(reviewId, user.id);
  }

  /**
   * Health check WebSocket
   */
  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('pong');
  }

  // ==========================================================================
  // ÉMISSION D'ÉVÉNEMENTS — appelés depuis le service
  // ==========================================================================

  /**
   * Émettre un événement de création d'avis
   * Cible : room produit + admins + room company du manager
   */
  emitReviewCreated(
    review: unknown,
    productId: string,
    managerProfileId: string,
  ): void {
    if (!this.server) return;
    const payload = { review, productId, timestamp: new Date() };

    this.server.to(`product:${productId}`).emit('review:created', payload);
    this.server.to('admins').emit('review:created', payload);
    this.server
      .to(`company:${managerProfileId}`)
      .emit('review:created', payload);

    this.logger.log(`[Reviews WS] review:created émis — produit ${productId}`);
  }

  /**
   * Émettre un événement de mise à jour d'avis
   * Cible : room produit + admins + room company du manager
   */
  emitReviewUpdated(
    review: unknown,
    productId: string,
    managerProfileId: string,
  ): void {
    if (!this.server) return;
    const payload = { review, productId, timestamp: new Date() };

    this.server.to(`product:${productId}`).emit('review:updated', payload);
    this.server.to('admins').emit('review:updated', payload);
    this.server
      .to(`company:${managerProfileId}`)
      .emit('review:updated', payload);

    this.logger.log(`[Reviews WS] review:updated émis — produit ${productId}`);
  }

  /**
   * Émettre un événement de suppression d'avis
   * Cible : room produit + admins + room company du manager
   */
  emitReviewDeleted(
    reviewId: string,
    productId: string,
    managerProfileId: string,
  ): void {
    if (!this.server) return;
    const payload = { reviewId, productId, timestamp: new Date() };

    this.server.to(`product:${productId}`).emit('review:deleted', payload);
    this.server.to('admins').emit('review:deleted', payload);
    this.server
      .to(`company:${managerProfileId}`)
      .emit('review:deleted', payload);

    this.logger.log(`[Reviews WS] review:deleted émis — produit ${productId}`);
  }

  /**
   * Émettre une mise à jour de note moyenne produit
   * Cible : room produit + admins
   */
  emitRatingUpdated(
    productId: string,
    ratingData: { averageRating: number; reviewCount: number },
  ): void {
    if (!this.server) return;
    const payload = { productId, ...ratingData, timestamp: new Date() };

    this.server.to(`product:${productId}`).emit('rating:updated', payload);
    this.server.to('admins').emit('rating:updated', payload);

    this.logger.log(`[Reviews WS] rating:updated émis — produit ${productId}`);
  }

  /**
   * Émettre une mise à jour de note moyenne company
   * Cible : room company + admins
   */
  emitCompanyRatingUpdated(
    managerProfileId: string,
    ratingData: { averageRating: number; ratedProductCount: number },
  ): void {
    if (!this.server) return;
    const payload = { managerProfileId, ...ratingData, timestamp: new Date() };

    this.server
      .to(`company:${managerProfileId}`)
      .emit('company:rating_updated', payload);
    this.server.to('admins').emit('company:rating_updated', payload);

    this.logger.log(
      `[Reviews WS] company:rating_updated émis — company ${managerProfileId}`,
    );
  }

  // ==========================================================================
  // UTILITAIRES
  // ==========================================================================

  private getUserFromSocket(
    client: Socket,
  ): { id: string; email: string; role: string } | null {
    const user = (
      client as unknown as {
        user?: { id: string; email: string; role: string };
      }
    ).user;
    return user ?? null;
  }
}
