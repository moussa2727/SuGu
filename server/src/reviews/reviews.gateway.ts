// ============================================================================
// ReviewsGateway — Socket.IO namespace /reviews
//
// Room conventions:
//   reviews:manager:<managerProfileId> → manager receives alerts for new
//                                        reviews on their products
//   reviews:admin                      → admin sees all review events
//
// Auth: WsJwtGuard validates JWT on connect; unauthenticated sockets are
// disconnected immediately.
// ============================================================================

import { Logger, UseGuards } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Subscription } from 'rxjs';

import {
  AppEventsService,
  ReviewsRealtimeEvent,
} from '@/common/events/app-events.service';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';

// Interface pour le socket avec utilisateur attaché
interface AuthenticatedSocket extends Socket {
  user: {
    id: string;
    role: string;
    profileId: string;
  };
}

@UseGuards(WsJwtGuard)
@WebSocketGateway({
  namespace: '/reviews',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
export class ReviewsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() private readonly server!: Server;

  private readonly logger = new Logger(ReviewsGateway.name);
  private reviewsSubscription!: Subscription;

  constructor(private readonly appEvents: AppEventsService) {}

  // ── Lifecycle ────────────────────────────────────────────────────────────────

  afterInit(): void {
    this.reviewsSubscription = this.appEvents.reviews$.subscribe((event) =>
      this.handleReviewEvent(event),
    );
    this.logger.log('ReviewsGateway initialised.');
  }

  handleConnection(client: AuthenticatedSocket): void {
    const user = client.user;
    if (!user) {
      client.disconnect(true);
      return;
    }

    if (user.role === 'MANAGER') {
      void client.join(`reviews:manager:${user.profileId}`);
    } else if (user.role === 'ADMIN') {
      void client.join('reviews:admin');
    }

    this.logger.debug(`Client connected: ${client.id} (${user.role})`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  // ── Internal event dispatcher ─────────────────────────────────────────────────

  private handleReviewEvent(event: ReviewsRealtimeEvent): void {
    switch (event.type) {
      case 'review:created':
        this.server
          .to(`reviews:manager:${event.managerProfileId}`)
          .to('reviews:admin')
          .emit('review:created', event.review);
        break;

      case 'review:updated':
        this.server
          .to(`reviews:manager:${event.managerProfileId}`)
          .to('reviews:admin')
          .emit('review:updated', event.review);
        break;

      case 'review:deleted':
        this.server
          .to(`reviews:manager:${event.managerProfileId}`)
          .to('reviews:admin')
          .emit('review:deleted', {
            reviewId: event.reviewId,
            productId: event.productId,
          });
        break;

      case 'rating:updated':
        this.server.to('reviews:admin').emit('rating:updated', {
          productId: event.productId,
          ...event.ratingData,
        });
        break;

      case 'company:rating_updated':
        this.server
          .to(`reviews:manager:${event.managerProfileId}`)
          .to('reviews:admin')
          .emit('company:rating_updated', {
            managerProfileId: event.managerProfileId,
            ...event.ratingData,
          });
        break;
    }
  }

  // ── Cleanup ───────────────────────────────────────────────────────────────────

  beforeApplicationShutdown(): void {
    this.reviewsSubscription?.unsubscribe();
  }
}
