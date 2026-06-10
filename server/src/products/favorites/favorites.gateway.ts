// favorites.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import {
  AddFavoriteDto,
  RemoveFavoriteDto,
  SyncFavoritesDto,
} from './dto/favorite.dto';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import {
  AppEventsService,
  FavoritesRealtimeEvent,
} from '@/common/events/app-events.service';
import { BaseGateway } from '@/common/events/base.gateway';
import type { AuthenticatedSocket } from '@/common/events/base.gateway';

interface AddFavoriteWsPayload {
  dto: AddFavoriteDto;
  sessionId?: string;
}
interface RemoveFavoriteWsPayload {
  dto: RemoveFavoriteDto;
  sessionId?: string;
}
interface SyncFavoritesWsPayload {
  dto: SyncFavoritesDto;
  sessionId?: string;
}

@WebSocketGateway({
  namespace: '/favorites',
  cors: { origin: process.env['FRONTEND_URL'], credentials: true },
})
export class FavoritesGateway extends BaseGateway {
  constructor(
    private readonly favoritesService: FavoritesService,
    appEvents: AppEventsService,
  ) {
    super(
      {
        namespace: '/favorites',
        verboseLogging: false,
        // Les favoris anonymes (sessionId) sont supportés
        allowUnauthenticated: true,
      },
      appEvents,
    );
  }

  // ── AppEvents handler ──────────────────────────────────────────────────────

  protected override onFavoriteEvent(event: FavoritesRealtimeEvent): void {
    switch (event.type) {
      case 'favorite:added':
        this.emitFavoriteAdded(
          event.userId,
          event.sessionId,
          event.productId,
          event.product,
          event.count,
        );
        break;
      case 'favorite:removed':
        this.emitFavoriteRemoved(
          event.userId,
          event.sessionId,
          event.productId,
          event.count,
        );
        break;
      case 'favorite:synced':
        this.emitFavoriteSynced(
          event.userId,
          event.count,
          event.oldCount,
          event.newCount,
        );
        break;
      case 'favorite:merged':
        this.emitFavoriteMerged(
          event.userId,
          event.count,
          event.oldCount,
          event.newCount,
        );
        break;
    }
  }

  // ── Message handlers — publics (anonymes OK) ───────────────────────────────

  @SubscribeMessage('addFavorite')
  async addFavorite(
    @MessageBody() payload: AddFavoriteWsPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getUserFromSocket(client);
    if (user) {
      return this.favoritesService.addFavorite(payload.dto.productId, user.id);
    } else if (payload.sessionId) {
      return this.favoritesService.addFavorite(
        payload.dto.productId,
        undefined,
        payload.sessionId,
      );
    }
    this.emitError(client, 'Session ID requis pour les utilisateurs anonymes');
    throw new Error('Session ID required');
  }

  @SubscribeMessage('removeFavorite')
  async removeFavorite(
    @MessageBody() payload: RemoveFavoriteWsPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getUserFromSocket(client);
    if (user) {
      await this.favoritesService.removeFavorite(
        payload.dto.productId,
        user.id,
      );
    } else if (payload.sessionId) {
      await this.favoritesService.removeFavorite(
        payload.dto.productId,
        undefined,
        payload.sessionId,
      );
    } else {
      this.emitError(client, 'Session ID requis');
      throw new Error('Session ID required');
    }
    return { success: true };
  }

  @SubscribeMessage('getFavorites')
  async getFavorites(
    @MessageBody()
    payload: { page?: number; limit?: number; sessionId?: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getUserFromSocket(client);
    if (user) {
      return this.favoritesService.getFavorites(
        user.id,
        undefined,
        payload.page || 1,
        payload.limit || 50,
      );
    } else if (payload.sessionId) {
      return this.favoritesService.getFavorites(
        undefined,
        payload.sessionId,
        payload.page || 1,
        payload.limit || 50,
      );
    }
    return { data: [], total: 0, page: 1, limit: 50, totalPages: 0 };
  }

  @SubscribeMessage('checkFavorite')
  async checkFavorite(
    @MessageBody() payload: { productId: string; sessionId?: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<{ isFavorite: boolean }> {
    const user = this.getUserFromSocket(client);
    if (user) {
      return {
        isFavorite: await this.favoritesService.isFavorite(
          payload.productId,
          user.id,
        ),
      };
    } else if (payload.sessionId) {
      return {
        isFavorite: await this.favoritesService.isFavorite(
          payload.productId,
          undefined,
          payload.sessionId,
        ),
      };
    }
    return { isFavorite: false };
  }

  @SubscribeMessage('countFavorites')
  async countFavorites(
    @MessageBody() payload: { sessionId?: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<{ count: number }> {
    const user = this.getUserFromSocket(client);
    if (user) {
      return { count: await this.favoritesService.countFavorites(user.id) };
    } else if (payload.sessionId) {
      return {
        count: await this.favoritesService.countFavorites(
          undefined,
          payload.sessionId,
        ),
      };
    }
    return { count: 0 };
  }

  // ── Message handlers — authentifiés requis ────────────────────────────────

  @SubscribeMessage('syncFavorites')
  @UseGuards(WsJwtGuard, RolesGuard)
  async syncFavorites(
    @MessageBody() payload: SyncFavoritesWsPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.favoritesService.syncFavorites(
      user.id,
      payload.dto.favoriteIds,
    );
  }

  @SubscribeMessage('mergeFavorites')
  @UseGuards(WsJwtGuard, RolesGuard)
  async mergeFavorites(
    @MessageBody() payload: { sessionId: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.favoritesService.mergeSessionFavorites(
      user.id,
      payload.sessionId,
    );
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket): void {
    client.emit('pong');
  }

  // ── Emit helpers ───────────────────────────────────────────────────────────

  private emitFavoriteAdded(
    userId: string | undefined,
    sessionId: string | undefined,
    productId: string,
    product: any,
    newCount: number,
  ): void {
    const data = { productId, product, count: newCount, timestamp: new Date() };
    if (userId) this.emitToUser(userId, 'favorite:added', data);
    if (sessionId)
      this.server?.to(`session:${sessionId}`).emit('favorite:added', data);
    this.emitToAdmins('favorite:activity', {
      type: 'added',
      userId,
      sessionId,
      productId,
      timestamp: new Date(),
    });
  }

  private emitFavoriteRemoved(
    userId: string | undefined,
    sessionId: string | undefined,
    productId: string,
    newCount: number,
  ): void {
    const data = { productId, count: newCount, timestamp: new Date() };
    if (userId) this.emitToUser(userId, 'favorite:removed', data);
    if (sessionId)
      this.server?.to(`session:${sessionId}`).emit('favorite:removed', data);
    this.emitToAdmins('favorite:activity', {
      type: 'removed',
      userId,
      sessionId,
      productId,
      timestamp: new Date(),
    });
  }

  private emitFavoriteSynced(
    userId?: string,
    total?: number,
    oldCount?: number,
    newCount?: number,
  ): void {
    if (userId)
      this.emitToUser(userId, 'favorite:synced', {
        total,
        oldCount,
        newCount,
        timestamp: new Date(),
      });
  }

  private emitFavoriteMerged(
    userId?: string,
    total?: number,
    oldCount?: number,
    newCount?: number,
  ): void {
    if (userId)
      this.emitToUser(userId, 'favorite:merged', {
        total,
        oldCount,
        newCount,
        timestamp: new Date(),
      });
  }
}
