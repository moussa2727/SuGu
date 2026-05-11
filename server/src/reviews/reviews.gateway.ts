// reviews.gateway.ts
// ============================================================================
// REVIEWS GATEWAY — étend BaseGateway
// ============================================================================

import { UseGuards } from '@nestjs/common';
import {
  WebSocketGateway,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import {
  AppEventsService,
  ReviewsRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ReviewsService } from './reviews.service';
import {
  CreateReviewDto,
  UpdateReviewDto,
  ModerateReviewDto,
  ReviewQueryDto,
} from './dto';


@UseGuards(WsJwtGuard, RolesGuard)
@WebSocketGateway({
  namespace: '/reviews',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
  transports: ['websocket', 'polling'],
})
export class ReviewsGateway extends baseGateway.BaseGateway {
  constructor(
    private readonly reviewsService: ReviewsService,
    appEvents: AppEventsService,
  ) {
    super(
      {
        namespace: '/reviews',
        verboseLogging: process.env.NODE_ENV === 'development',
        allowUnauthenticated: true,
      },
      appEvents,
    );
  }

  // ==========================================================================
  // IMPLÉMENTATION DE L'ABSTRACTION - GESTION DES ÉVÉNEMENTS MÉTIER
  // ==========================================================================

  protected override onReviewEvent(event: ReviewsRealtimeEvent): void {
    switch (event.type) {
      case 'review:created': {
        const { review, productId, managerProfileId, triggeredBy } = event;

        if (managerProfileId && managerProfileId !== 'unknown') {
          this.emitToManager(managerProfileId, 'review:created', {
            review,
            productId,
            triggeredBy,
            timestamp: new Date().toISOString(),
          });
        }

        this.emitToAdmins('review:created', {
          review,
          productId,
          managerProfileId,
          triggeredBy,
          timestamp: new Date().toISOString(),
        });

        if (productId) {
          this.server?.to(`product:${productId}`).emit('review:created', {
            review,
            productId,
            timestamp: new Date().toISOString(),
          });
        }

        this.server?.to('reviews:live').emit('review:created', {
          review,
          productId,
          managerProfileId,
          timestamp: new Date().toISOString(),
        });

        if (this.config.verboseLogging) {
          this.logger.log(
            `Review created for product ${productId} by ${triggeredBy}`,
          );
        }
        break;
      }

      case 'review:updated': {
        const { review, productId, managerProfileId, triggeredBy } = event;

        if (managerProfileId && managerProfileId !== 'unknown') {
          this.emitToManager(managerProfileId, 'review:updated', {
            review,
            productId,
            triggeredBy,
            timestamp: new Date().toISOString(),
          });
        }

        this.emitToAdmins('review:updated', {
          review,
          productId,
          managerProfileId,
          triggeredBy,
          timestamp: new Date().toISOString(),
        });

        if (productId) {
          this.server?.to(`product:${productId}`).emit('review:updated', {
            review,
            productId,
            timestamp: new Date().toISOString(),
          });
        }
        break;
      }

      case 'review:deleted': {
        const { reviewId, productId, managerProfileId, triggeredBy } = event;

        if (managerProfileId && managerProfileId !== 'unknown') {
          this.emitToManager(managerProfileId, 'review:deleted', {
            reviewId,
            productId,
            triggeredBy,
            timestamp: new Date().toISOString(),
          });
        }

        this.emitToAdmins('review:deleted', {
          reviewId,
          productId,
          managerProfileId,
          triggeredBy,
          timestamp: new Date().toISOString(),
        });

        if (productId) {
          this.server?.to(`product:${productId}`).emit('review:deleted', {
            reviewId,
            productId,
            timestamp: new Date().toISOString(),
          });
        }
        break;
      }

      case 'rating:updated': {
        const { productId, ratingData, triggeredBy } = event;

        this.broadcast('rating:updated', {
          productId,
          averageRating: ratingData.averageRating,
          reviewCount: ratingData.reviewCount,
          triggeredBy,
          timestamp: new Date().toISOString(),
        });

        this.server?.to(`product:${productId}`).emit('rating:updated', {
          productId,
          averageRating: ratingData.averageRating,
          reviewCount: ratingData.reviewCount,
          timestamp: new Date().toISOString(),
        });

        if (this.config.verboseLogging) {
          this.logger.log(
            `Rating updated for product ${productId}: ${ratingData.averageRating} (${ratingData.reviewCount} reviews)`,
          );
        }
        break;
      }

      case 'company:rating_updated': {
        const { managerProfileId, ratingData, triggeredBy } = event;

        if (managerProfileId && managerProfileId !== 'unknown') {
          this.emitToManager(managerProfileId, 'company:rating_updated', {
            managerProfileId,
            averageRating: ratingData.averageRating,
            ratedProductCount: ratingData.ratedProductCount,
            triggeredBy,
            timestamp: new Date().toISOString(),
          });
        }

        this.emitToAdmins('company:rating_updated', {
          managerProfileId,
          averageRating: ratingData.averageRating,
          ratedProductCount: ratingData.ratedProductCount,
          triggeredBy,
          timestamp: new Date().toISOString(),
        });
        break;
      }

      default: {
        const _exhaustiveCheck: never = event;
        this.logger.warn(
          `Unhandled review event type: ${(_exhaustiveCheck as any).type}`,
        );
      }
    }
  }

  // ==========================================================================
  // MESSAGE HANDLERS (client → server)
  // ==========================================================================

  @SubscribeMessage('reviews:subscribe')
  async handleSubscribe(
    @MessageBody() data: { productId?: string; type?: 'product' | 'live' },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; message?: string }> {
    if (data.productId) {
      await client.join(`product:${data.productId}`);
      client.emit('reviews:subscribed', {
        productId: data.productId,
        timestamp: new Date().toISOString(),
      });
      return {
        success: true,
        message: `Subscribed to reviews for product ${data.productId}`,
      };
    }

    if (data.type === 'live') {
      await client.join('reviews:live');
      client.emit('reviews:subscribed', {
        type: 'live',
        timestamp: new Date().toISOString(),
      });
      return { success: true, message: 'Subscribed to live reviews feed' };
    }

    return { success: false, message: 'Invalid subscription parameters' };
  }

  @SubscribeMessage('reviews:unsubscribe')
  async handleUnsubscribe(
    @MessageBody() data: { productId?: string; type?: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean }> {
    if (data.productId) {
      await client.leave(`product:${data.productId}`);
      client.emit('reviews:unsubscribed', { productId: data.productId });
    }

    if (data.type === 'live') {
      await client.leave('reviews:live');
      client.emit('reviews:unsubscribed', { type: 'live' });
    }

    return { success: true };
  }

  @SubscribeMessage('reviews:getProductReviews')
  async handleGetProductReviews(
    @MessageBody()
    data: {
      productId: string;
      page?: number;
      limit?: number;
      sortBy?: 'createdAt' | 'rating' | 'likeCount';
      sortOrder?: 'asc' | 'desc';
    },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const query: ReviewQueryDto = {
      productId: data.productId,
      page: data.page || 1,
      limit: data.limit || 10,
      sortBy: data.sortBy,
      sortOrder: data.sortOrder,
    };
    const reviews = await this.reviewsService.findByProduct(
      data.productId,
      query,
    );
    client.emit('reviews:product_reviews', {
      productId: data.productId,
      reviews,
      timestamp: new Date().toISOString(),
    });
    return reviews;
  }

  @SubscribeMessage('reviews:getCompanyReviews')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async handleGetCompanyReviews(
    @MessageBody()
    data: { managerProfileId?: string; page?: number; limit?: number },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);

    let managerProfileId = data.managerProfileId;
    if (user.role === UserRole.MANAGER) {
      managerProfileId = user.managerProfileId || undefined;
    }

    if (!managerProfileId) {
      this.emitError(
        client,
        'Manager profile ID requis',
        'MANAGER_PROFILE_REQUIRED',
      );
      return null;
    }

    if (
      user.role !== UserRole.ADMIN &&
      user.managerProfileId !== managerProfileId
    ) {
      this.emitError(client, 'Accès non autorisé', 'FORBIDDEN');
      return null;
    }

    const currentUser = this.buildCurrentUser(user);
    const query: ReviewQueryDto = {
      page: data.page || 1,
      limit: data.limit || 20,
    };

    const reviews = await this.reviewsService.findAll(query, currentUser);

    client.emit('reviews:company_reviews', {
      managerProfileId,
      reviews,
      timestamp: new Date().toISOString(),
    });
    return reviews;
  }

  @SubscribeMessage('reviews:create')
  @Roles(UserRole.CLIENT)
  async handleCreateReview(
    @MessageBody()
    data: {
      productId: string;
      rating: number;
      title?: string;
      comment?: string;
    },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; review?: any; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      const currentUser = this.buildCurrentUser(user);
      const createDto: CreateReviewDto = {
        productId: data.productId,
        rating: data.rating,
        title: data.title,
        comment: data.comment,
      };
      const review = await this.reviewsService.create(createDto, currentUser);
      return { success: true, review };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'REVIEW_CREATE_FAILED');
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('reviews:update')
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  async handleUpdateReview(
    @MessageBody()
    data: {
      reviewId: string;
      rating?: number;
      title?: string;
      comment?: string;
    },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; review?: any; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      const currentUser = this.buildCurrentUser(user);
      const updateDto: UpdateReviewDto = {
        rating: data.rating,
        title: data.title,
        comment: data.comment,
      };
      const review = await this.reviewsService.update(
        data.reviewId,
        updateDto,
        currentUser,
      );
      return { success: true, review };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'REVIEW_UPDATE_FAILED');
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('reviews:delete')
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  async handleDeleteReview(
    @MessageBody() data: { reviewId: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      const currentUser = this.buildCurrentUser(user);
      await this.reviewsService.remove(data.reviewId, currentUser);
      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'REVIEW_DELETE_FAILED');
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('reviews:like')
  @Roles(UserRole.CLIENT)
  async handleLikeReview(
    @MessageBody() data: { reviewId: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{
    success: boolean;
    liked?: boolean;
    likeCount?: number;
    error?: string;
  }> {
    try {
      const user = this.getRequiredUser(client);
      const currentUser = this.buildCurrentUser(user);
      const result = await this.reviewsService.toggleLike(
        data.reviewId,
        currentUser,
      );
      return {
        success: true,
        liked: result.liked,
        likeCount: result.likeCount,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('reviews:moderate')
  @Roles(UserRole.ADMIN)
  async handleModerateReview(
    @MessageBody() data: { reviewId: string; isVisible: boolean },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; review?: any; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      const currentUser = this.buildCurrentUser(user);
      const moderateDto: ModerateReviewDto = { isVisible: data.isVisible };
      const review = await this.reviewsService.moderate(
        data.reviewId,
        moderateDto,
        currentUser,
      );

      this.emitToAdmins('review:moderated', {
        reviewId: data.reviewId,
        isVisible: data.isVisible,
        moderatedBy: user.id,
        timestamp: new Date().toISOString(),
      });

      return { success: true, review };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'REVIEW_MODERATE_FAILED');
      return { success: false, error: errorMessage };
    }
  }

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
    socket.emit('connected', {
      namespace: this.config.namespace,
      userId: user?.id,
      role: user?.role,
      timestamp: new Date().toISOString(),
    });

    if (user) {
      const currentUser = this.buildCurrentUser(user);

      if (user.role === UserRole.MANAGER && user.managerProfileId) {
        await socket.join(`reviews:manager:${user.managerProfileId}`);
        const stats = await this.reviewsService.findAll(
          { limit: 1 },
          currentUser,
        );
        socket.emit('reviews:manager_stats', {
          stats: stats.meta,
          timestamp: new Date().toISOString(),
        });
      }

      if (user.role === UserRole.ADMIN) {
        await socket.join('reviews:admin');
        await socket.join('reviews:live');
        const stats = await this.reviewsService.findAll(
          { limit: 1 },
          currentUser,
        );
        socket.emit('reviews:admin_stats', {
          stats: stats.meta,
          timestamp: new Date().toISOString(),
        });
      }

      if (user.role === UserRole.CLIENT) {
        const myReviews = await this.reviewsService.findMyReviews(
          { page: 1, limit: 20 },
          currentUser,
        );
        socket.emit('reviews:my_reviews', {
          reviews: myReviews,
          timestamp: new Date().toISOString(),
        });
      }
    }

    this.logger.debug(
      `Initial data sent to ${user ? this.maskId(user.id) : 'anonymous'} on /reviews`,
    );
  }
}
