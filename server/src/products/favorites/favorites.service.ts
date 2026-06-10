// favorites.service.ts - Version corrigée
// ============================================================================
// FAVORITES SERVICE - Version avec Cache et Gateway
// ============================================================================

import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/cache/redis.service';
import { ProductsService } from '@/products/products.service';
import { AppEventsService } from '@/common/events/app-events.service';
import { QueueService } from '@/queue/queue.service';
import {
  SyncFavoritesResultDto,
  FavoriteResponseDto,
  FavoriteProductDto,
} from './dto/favorite.dto';
import { v4 as uuidv4 } from 'uuid';

// Type pour les événements internes (avec produit optionnel)
interface FavoriteEventPayload {
  type:
    | 'favorite:added'
    | 'favorite:removed'
    | 'favorite:synced'
    | 'favorite:merged';
  userId?: string;
  sessionId?: string;
  productId?: string;
  product?: FavoriteProductDto; // Peut être undefined pour 'removed'
  count: number;
  oldCount?: number;
  newCount?: number;
  triggeredBy?: string;
}

@Injectable()
export class FavoritesService {
  private readonly logger = new Logger(FavoritesService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly SESSION_TTL = 30 * 24 * 60 * 60; // 30 jours
  private readonly FAVORITE_COOKIE_NAME = 'favorite_session';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly productsService: ProductsService,
    private readonly appEvents: AppEventsService,
    @Inject(forwardRef(() => QueueService))
    private readonly queueService: QueueService,
  ) {}

  // ==================== COOKIE HELPERS ====================

  generateSessionId(existingSessionId?: string): string {
    if (existingSessionId && this.isValidSessionId(existingSessionId)) {
      return existingSessionId;
    }
    return uuidv4();
  }

  private isValidSessionId(sessionId: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(sessionId);
  }

  getCookieOptions(maxAge?: number): {
    name: string;
    options: {
      httpOnly: boolean;
      secure: boolean;
      sameSite: 'lax' | 'strict' | 'none';
      maxAge: number;
      path: string;
    };
  } {
    return {
      name: this.FAVORITE_COOKIE_NAME,
      options: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: maxAge || this.SESSION_TTL * 1000,
        path: '/',
      },
    };
  }

  // ==================== PRIVATE HELPERS ====================

  private getCacheKey(userId?: string, sessionId?: string): string {
    if (userId) return `favorites:user:${userId}`;
    if (sessionId) return `favorites:session:${sessionId}`;
    return 'favorites:empty';
  }

  private async invalidateCache(
    userId?: string,
    sessionId?: string,
  ): Promise<void> {
    const keys: string[] = [];
    if (userId) keys.push(this.getCacheKey(userId));
    if (sessionId) keys.push(this.getCacheKey(undefined, sessionId));

    if (keys.length > 0) {
      await Promise.all(keys.map((key) => this.redisService.del(key)));
    }

    await this.invalidatePaginatedCaches(userId, sessionId);
  }

  private async invalidatePaginatedCaches(
    userId?: string,
    sessionId?: string,
  ): Promise<void> {
    const pattern = userId
      ? `favorites:list:user:${userId}:*`
      : sessionId
        ? `favorites:list:session:${sessionId}:*`
        : null;

    if (pattern) {
      await this.redisService.delPattern(pattern);
    }
  }

  private mapToFavoriteProductDto(product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    discountPrice: number | null;
    photoUrl: string | null;
    stockQuantity: number;
    isOutOfStock: boolean;
  }): FavoriteProductDto {
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      discountPrice: product.discountPrice,
      photoUrl: product.photoUrl,
      stockQuantity: product.stockQuantity,
      isOutOfStock: product.isOutOfStock,
    };
  }

  private async emitFavoriteEvent(
    payload: FavoriteEventPayload,
  ): Promise<void> {
    this.appEvents.emitFavorites({
      type: payload.type,
      userId: payload.userId,
      sessionId: payload.sessionId,
      productId: payload.productId || '',
      product: payload.product as FavoriteProductDto,
      count: payload.count,
      oldCount: payload.oldCount,
      newCount: payload.newCount,
    });

    // Notification optionnelle - DÉSACTIVÉE pour les favoris (trop de bruit)
    // On ne notifie que pour les événements importants (ex: fusion réussie)
    if (payload.type === 'favorite:merged' && payload.userId) {
      // Note: 'SYSTEM' est un type valide dans NotificationType
      await this.queueService
        .addNotificationJob({
          userId: payload.userId,
          type: 'push',
          title: 'Favoris synchronisés',
          body: `Vos ${payload.count} favoris ont été synchronisés avec succès`,
          priority: 'low',
        })
        .catch((err) =>
          this.logger.warn(`Failed to queue notification: ${err.message}`),
        );
    }
  }

  // ==================== CORE FAVORITE OPERATIONS ====================

  async addFavorite(
    productId: string,
    userId?: string,
    sessionId?: string,
  ): Promise<FavoriteResponseDto> {
    if (!userId && !sessionId) {
      throw new Error('Either userId or sessionId must be provided');
    }

    const product = await this.productsService.findById(productId);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.favorite.findFirst({
        where: {
          productId,
          ...(userId ? { userId } : { sessionId }),
        },
      });

      if (existing) {
        throw new ConflictException('Ce produit est déjà dans vos favoris');
      }

      if (sessionId && !userId) {
        const session = await tx.favoriteSession.findUnique({
          where: { sessionId },
        });

        if (!session) {
          await tx.favoriteSession.create({
            data: {
              sessionId,
              expiresAt: new Date(Date.now() + this.SESSION_TTL * 1000),
            },
          });
        } else {
          await tx.favoriteSession.update({
            where: { sessionId },
            data: { expiresAt: new Date(Date.now() + this.SESSION_TTL * 1000) },
          });
        }
      }

      const favorite = await tx.favorite.create({
        data: {
          userId: userId || null,
          sessionId: sessionId || null,
          productId,
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              discountPrice: true,
              photoUrl: true,
              stockQuantity: true,
              isOutOfStock: true,
            },
          },
        },
      });

      return favorite;
    });

    await this.invalidateCache(userId, sessionId);

    const newCount = await this.countFavorites(userId, sessionId);
    const productDto = this.mapToFavoriteProductDto(result.product);

    await this.emitFavoriteEvent({
      type: 'favorite:added',
      userId,
      sessionId,
      productId,
      product: productDto,
      count: newCount,
    });

    this.logger.log(
      `Favorite added: user=${userId}, session=${sessionId}, product=${productId}`,
    );

    return {
      id: result.id,
      productId: result.productId,
      product: productDto,
      createdAt: result.createdAt,
    };
  }

  async removeFavorite(
    productId: string,
    userId?: string,
    sessionId?: string,
  ): Promise<void> {
    if (!userId && !sessionId) {
      throw new Error('Either userId or sessionId must be provided');
    }

    await this.prisma.$transaction(async (tx) => {
      const where = {
        productId,
        ...(userId ? { userId } : { sessionId }),
      };

      const favorite = await tx.favorite.findFirst({ where });

      if (!favorite) {
        throw new NotFoundException('Favori non trouvé');
      }

      await tx.favorite.delete({
        where: { id: favorite.id },
      });

      return favorite;
    });

    await this.invalidateCache(userId, sessionId);

    const newCount = await this.countFavorites(userId, sessionId);

    // Pour 'removed', on passe product = undefined (c'est autorisé)
    await this.emitFavoriteEvent({
      type: 'favorite:removed',
      userId,
      sessionId,
      productId,
      product: undefined,
      count: newCount,
    });

    this.logger.log(
      `Favorite removed: user=${userId}, session=${sessionId}, product=${productId}`,
    );
  }

  async getFavorites(
    userId?: string,
    sessionId?: string,
    page: number = 1,
    limit: number = 50,
  ): Promise<{
    data: FavoriteResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    if (!userId && !sessionId) {
      return { data: [], total: 0, page, limit, totalPages: 0 };
    }

    const cacheKey = `favorites:list:${userId ? `user:${userId}` : `session:${sessionId}`}:${page}:${limit}`;
    const cached = await this.redisService.get<{
      data: FavoriteResponseDto[];
      total: number;
    }>(cacheKey);

    if (cached) {
      return {
        data: cached.data,
        total: cached.total,
        page,
        limit,
        totalPages: Math.ceil(cached.total / limit),
      };
    }

    const skip = (page - 1) * limit;
    const where = userId ? { userId } : { sessionId };

    const [favorites, total] = await Promise.all([
      this.prisma.favorite.findMany({
        where,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              discountPrice: true,
              photoUrl: true,
              stockQuantity: true,
              isOutOfStock: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.favorite.count({ where }),
    ]);

    const result = {
      data: favorites.map((fav) => ({
        id: fav.id,
        productId: fav.productId,
        product: this.mapToFavoriteProductDto(fav.product),
        createdAt: fav.createdAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };

    if (page <= 5) {
      await this.redisService.set(
        cacheKey,
        { data: result.data, total },
        this.CACHE_TTL,
      );
    }

    return result;
  }

  async isFavorite(
    productId: string,
    userId?: string,
    sessionId?: string,
  ): Promise<boolean> {
    if (!userId && !sessionId) return false;

    const where = {
      productId,
      ...(userId ? { userId } : { sessionId }),
    };

    const count = await this.prisma.favorite.count({ where });
    return count > 0;
  }

  async countFavorites(userId?: string, sessionId?: string): Promise<number> {
    if (!userId && !sessionId) return 0;

    const cacheKey = this.getCacheKey(userId, sessionId);
    const cached = await this.redisService.get<number>(cacheKey);

    if (cached !== null) {
      return cached;
    }

    const where = userId ? { userId } : { sessionId };
    const count = await this.prisma.favorite.count({ where });

    await this.redisService.set(cacheKey, count, this.CACHE_TTL);

    return count;
  }

  // ==================== SYNC & MERGE ====================

  async syncFavorites(
    userId: string,
    productIds: string[],
  ): Promise<SyncFavoritesResultDto> {
    const result = await this.prisma.$transaction(async (tx) => {
      const currentFavs = await tx.favorite.findMany({
        where: { userId },
        select: { productId: true },
      });
      const currentIds = new Set(currentFavs.map((f) => f.productId));

      const toAdd = productIds.filter((id) => !currentIds.has(id));
      const toRemove = currentFavs.filter(
        (f) => !productIds.includes(f.productId),
      );

      let added = 0;
      let removed = 0;

      if (toAdd.length > 0) {
        const createResult = await tx.favorite.createMany({
          data: toAdd.map((productId) => ({ userId, productId })),
          skipDuplicates: true,
        });
        added = createResult.count;
      }

      if (toRemove.length > 0) {
        const deleteResult = await tx.favorite.deleteMany({
          where: {
            userId,
            productId: { in: toRemove.map((f) => f.productId) },
          },
        });
        removed = deleteResult.count;
      }

      const finalTotal = await tx.favorite.count({ where: { userId } });

      return { added, removed, finalTotal, oldCount: currentIds.size };
    });

    await this.invalidateCache(userId);

    await this.emitFavoriteEvent({
      type: 'favorite:synced',
      userId,
      count: result.finalTotal,
      oldCount: result.oldCount,
      newCount: result.finalTotal,
    });

    this.logger.log(
      `Sync: user=${userId}, added=${result.added}, removed=${result.removed}, total=${result.finalTotal}`,
    );

    return {
      merged: result.added + result.removed,
      added: result.added,
      removed: result.removed,
      total: result.finalTotal,
    };
  }

  async mergeSessionFavorites(
    userId: string,
    sessionId: string,
  ): Promise<SyncFavoritesResultDto> {
    const result = await this.prisma.$transaction(async (tx) => {
      const anonymousFavs = await tx.favorite.findMany({
        where: { sessionId },
        select: { id: true, productId: true },
      });

      if (anonymousFavs.length === 0) {
        const total = await tx.favorite.count({ where: { userId } });
        return { merged: 0, added: 0, removed: 0, total, oldCount: total };
      }

      const userFavs = await tx.favorite.findMany({
        where: { userId },
        select: { productId: true },
      });
      const userProductIds = new Set(userFavs.map((f) => f.productId));

      const toTransferProducts: string[] = [];
      const duplicateIds: string[] = [];

      for (const fav of anonymousFavs) {
        if (userProductIds.has(fav.productId)) {
          duplicateIds.push(fav.id);
        } else {
          toTransferProducts.push(fav.productId);
        }
      }

      let added = 0;

      if (toTransferProducts.length > 0) {
        const createResult = await tx.favorite.createMany({
          data: toTransferProducts.map((productId) => ({ userId, productId })),
          skipDuplicates: true,
        });
        added = createResult.count;
      }

      if (anonymousFavs.length > 0) {
        await tx.favorite.deleteMany({
          where: { sessionId },
        });
      }

      await tx.favoriteSession.deleteMany({
        where: { sessionId },
      });

      const finalTotal = await tx.favorite.count({ where: { userId } });

      return {
        merged: anonymousFavs.length,
        added,
        removed: duplicateIds.length,
        total: finalTotal,
        oldCount: userProductIds.size,
      };
    });

    await Promise.all([
      this.invalidateCache(userId),
      this.invalidateCache(undefined, sessionId),
    ]);

    await this.emitFavoriteEvent({
      type: 'favorite:merged',
      userId,
      count: result.total,
      oldCount: result.oldCount,
      newCount: result.total,
    });

    this.logger.log(
      `Merge: user=${userId}, session=${sessionId}. ` +
        `Ajoutés: ${result.added}, Total final: ${result.total}`,
    );

    return {
      merged: result.merged,
      added: result.added,
      removed: result.removed,
      total: result.total,
    };
  }

  // ==================== CLEANUP ====================

  async cleanupExpiredSessions(): Promise<number> {
    const result = await this.prisma.$transaction(async (tx) => {
      const expired = await tx.favoriteSession.findMany({
        where: { expiresAt: { lt: new Date() } },
        select: { sessionId: true },
      });

      if (expired.length === 0) return 0;

      const expiredSessionIds = expired.map((s) => s.sessionId);

      await tx.favorite.deleteMany({
        where: { sessionId: { in: expiredSessionIds } },
      });

      await tx.favoriteSession.deleteMany({
        where: { sessionId: { in: expiredSessionIds } },
      });

      this.logger.log(`Cleaned up ${expired.length} expired sessions`);

      return expired.length;
    });

    return result;
  }

  async cleanupOrphanedFavorites(): Promise<number> {
    const result = await this.prisma.$transaction(async (tx) => {
      const deleted = await tx.favorite.deleteMany({
        where: {
          AND: [{ userId: null }, { sessionId: null }],
        },
      });

      return deleted.count;
    });

    this.logger.log(`Cleaned up ${result} orphaned favorites`);
    return result;
  }

  // ==================== BATCH OPERATIONS ====================

  async getFavoritesBatch(
    userId: string,
    productIds: string[],
  ): Promise<Map<string, boolean>> {
    const favorites = await this.prisma.favorite.findMany({
      where: {
        userId,
        productId: { in: productIds },
      },
      select: { productId: true },
    });

    const favoriteSet = new Set(favorites.map((f) => f.productId));
    const result = new Map<string, boolean>();

    for (const productId of productIds) {
      result.set(productId, favoriteSet.has(productId));
    }

    return result;
  }
}
