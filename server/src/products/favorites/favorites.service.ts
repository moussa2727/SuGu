// ============================================================================
// FAVORITES SERVICE
// ============================================================================

import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/cache/redis.service';
import { ProductsService } from '@/products/products.service';
import { Prisma } from '@prisma/client';
import { SyncFavoritesResultDto } from './dto/favorite.dto';

interface FavoriteWithProduct {
  id: string;
  productId: string;
  createdAt: Date;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    discountPrice: number | null;
    photoUrl: string | null;
    stockQuantity: number;
    isOutOfStock: boolean;
  };
}

@Injectable()
export class FavoritesService {
  private readonly logger = new Logger(FavoritesService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly SESSION_TTL = 30 * 24 * 60 * 60; // 30 jours

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly productsService: ProductsService,
  ) {}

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
    if (userId) await this.redisService.del(this.getCacheKey(userId));
    if (sessionId)
      await this.redisService.del(this.getCacheKey(undefined, sessionId));
  }

  private async ensureSessionExists(sessionId: string): Promise<void> {
    const existing = await this.prisma.favoriteSession.findUnique({
      where: { sessionId },
    });

    if (!existing) {
      await this.prisma.favoriteSession.create({
        data: {
          sessionId,
          expiresAt: new Date(Date.now() + this.SESSION_TTL * 1000),
        },
      });
    }
  }

  // ==================== CORE FAVORITE OPERATIONS ====================

  /**
   * Ajouter un favori (authentifié ou anonyme)
   */
  async addFavorite(
    productId: string,
    userId?: string,
    sessionId?: string,
  ): Promise<FavoriteWithProduct> {
    if (!userId && !sessionId) {
      throw new Error('Either userId or sessionId must be provided');
    }

    // Vérifier que le produit existe et est visible
    const product = await this.productsService.findById(productId);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (!product.isActive) {
      throw new ConflictException("Ce produit n'est pas disponible");
    }

    try {
      // Pour les sessions anonymes, s'assurer que la session existe
      if (sessionId && !userId) {
        await this.ensureSessionExists(sessionId);
      }

      const favorite = await this.prisma.favorite.create({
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

      await this.invalidateCache(userId, sessionId);
      this.logger.log(
        `Favorite added: user=${userId}, session=${sessionId}, product=${productId}`,
      );

      return favorite;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Ce produit est déjà dans vos favoris');
        }
      }
      throw error;
    }
  }

  /**
   * Supprimer un favori (authentifié ou anonyme)
   */
  async removeFavorite(
    productId: string,
    userId?: string,
    sessionId?: string,
  ): Promise<void> {
    if (!userId && !sessionId) {
      throw new Error('Either userId or sessionId must be provided');
    }

    const where: Prisma.FavoriteWhereInput = {
      productId,
      ...(userId ? { userId } : { sessionId }),
    };

    const favorite = await this.prisma.favorite.findFirst({ where });

    if (!favorite) {
      throw new NotFoundException('Favori non trouvé');
    }

    await this.prisma.favorite.delete({
      where: { id: favorite.id },
    });

    await this.invalidateCache(userId, sessionId);
    this.logger.log(
      `Favorite removed: user=${userId}, session=${sessionId}, product=${productId}`,
    );
  }

  /**
   * Récupérer tous les favoris (authentifié ou anonyme)
   */
  async getFavorites(
    userId?: string,
    sessionId?: string,
    page: number = 1,
    limit: number = 50,
  ): Promise<{
    data: FavoriteWithProduct[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    if (!userId && !sessionId) {
      return { data: [], total: 0, page, limit, totalPages: 0 };
    }

    const cacheKey = this.getCacheKey(userId, sessionId);
    const cached = await this.redisService.get<{
      data: FavoriteWithProduct[];
      total: number;
    }>(cacheKey);

    if (cached) {
      const { data, total } = cached;
      return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }

    const skip = (page - 1) * limit;
    const where: Prisma.FavoriteWhereInput = userId
      ? { userId }
      : { sessionId };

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
      data: favorites as FavoriteWithProduct[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };

    // Mettre en cache seulement les 5 premières pages
    if (page <= 5) {
      await this.redisService.set(
        cacheKey,
        { data: favorites as FavoriteWithProduct[], total },
        this.CACHE_TTL,
      );
    }

    return result;
  }

  /**
   * Vérifier si un produit est dans les favoris
   */
  async isFavorite(
    productId: string,
    userId?: string,
    sessionId?: string,
  ): Promise<boolean> {
    if (!userId && !sessionId) return false;

    const where: Prisma.FavoriteWhereInput = {
      productId,
      ...(userId ? { userId } : { sessionId }),
    };

    const count = await this.prisma.favorite.count({ where });
    return count > 0;
  }

  /**
   * Compter les favoris d'un utilisateur/session
   */
  async countFavorites(userId?: string, sessionId?: string): Promise<number> {
    if (!userId && !sessionId) return 0;

    const where: Prisma.FavoriteWhereInput = userId
      ? { userId }
      : { sessionId };
    return this.prisma.favorite.count({ where });
  }

  // ==================== SYNC & MERGE ====================

  /**
   * Synchroniser les favoris locaux (anonymes) vers le compte utilisateur
   * Appelé après connexion
   */
  async syncFavorites(
    userId: string,
    productIds: string[],
  ): Promise<SyncFavoritesResultDto> {
    // 1. Récupérer l'état actuel en base
    const currentFavs = await this.prisma.favorite.findMany({
      where: { userId },
      select: { productId: true },
    });
    const currentIds = currentFavs.map((f) => f.productId);

    // 2. Calculer dynamiquement les ajouts et suppressions
    const toAdd = productIds.filter((id) => !currentIds.includes(id));
    const toRemove = currentIds.filter((id) => !productIds.includes(id));

    // 3. Exécuter les opérations (Exemple simplifié)
    if (toAdd.length > 0) {
      await this.prisma.favorite.createMany({
        data: toAdd.map((productId) => ({ userId, productId })),
      });
    }
    if (toRemove.length > 0) {
      await this.prisma.favorite.deleteMany({
        where: { userId, productId: { in: toRemove } },
      });
    }

    const finalTotal = await this.prisma.favorite.count({ where: { userId } });

    // Retourne les calculs réels basés sur l'exécution
    return {
      added: toAdd.length,
      removed: toRemove.length,
      merged: toAdd.length + toRemove.length, // Calcul dynamique du total des modifs
      total: finalTotal,
    };
  }

  /**
   * Fusionner les favoris d'une session anonyme vers un compte utilisateur
   * Combine les deux listes sans doublons
   */
  async mergeSessionFavorites(
    userId: string,
    sessionId: string,
  ): Promise<SyncFavoritesResultDto> {
    // 1. Récupérer les favoris de la session anonyme
    const anonymousFavs = await this.prisma.favorite.findMany({
      where: { sessionId },
    });

    // Si la session est vide, on retourne l'état actuel de l'utilisateur
    if (anonymousFavs.length === 0) {
      const total = await this.prisma.favorite.count({ where: { userId } });
      return { merged: 0, added: 0, removed: 0, total };
    }

    // 2. Récupérer les favoris actuels de l'utilisateur pour détecter les doublons
    const userFavs = await this.prisma.favorite.findMany({
      where: { userId },
      select: { productId: true },
    });
    const userProductIds = new Set(userFavs.map((f) => f.productId));

    // 3. Trier les favoris anonymes
    const toTransferIds: string[] = []; // Nouveaux produits à lier à l'user
    const duplicateIds: string[] = []; // Produits déjà présents chez l'user

    for (const fav of anonymousFavs) {
      if (userProductIds.has(fav.productId)) {
        duplicateIds.push(fav.id);
      } else {
        toTransferIds.push(fav.id);
      }
    }

    // 4. Exécuter les opérations en base de données
    // On transfère les nouveaux produits
    if (toTransferIds.length > 0) {
      await this.prisma.favorite.updateMany({
        where: { id: { in: toTransferIds } },
        data: {
          userId,
          sessionId: null, // On retire le lien avec la session
        },
      });
    }

    // On supprime les doublons de la session anonyme pour nettoyer
    if (duplicateIds.length > 0) {
      await this.prisma.favorite.deleteMany({
        where: { id: { in: duplicateIds } },
      });
    }

    // 5. Nettoyage final : Invalider les caches Redis
    await Promise.all([
      this.invalidateCache(userId),
      this.invalidateCache(undefined, sessionId),
    ]);

    const finalTotal = await this.prisma.favorite.count({ where: { userId } });

    this.logger.log(
      `Merge: user=${userId}, session=${sessionId}. ` +
        `Transférés: ${toTransferIds.length}, Doublons supprimés: ${duplicateIds.length}, Total final: ${finalTotal}`,
    );

    return {
      merged: anonymousFavs.length, // Total traité dans la session
      added: toTransferIds.length, // Réellement ajoutés au compte
      removed: duplicateIds.length, // Supprimés car déjà présents
      total: finalTotal, // Compte final de l'utilisateur
    };
  }

  /**
   * Nettoyer les sessions anonymes expirées (CRON)
   */
  async cleanupExpiredSessions(): Promise<number> {
    const expired = await this.prisma.favoriteSession.findMany({
      where: { expiresAt: { lt: new Date() } },
      select: { sessionId: true },
    });

    if (expired.length === 0) return 0;

    const expiredSessionIds = expired.map((s) => s.sessionId);

    // Supprimer les favoris associés aux sessions expirées
    await this.prisma.favorite.deleteMany({
      where: { sessionId: { in: expiredSessionIds } },
    });

    // Supprimer les sessions expirées
    await this.prisma.favoriteSession.deleteMany({
      where: { sessionId: { in: expiredSessionIds } },
    });

    this.logger.log(`Cleaned up ${expired.length} expired favorite sessions`);

    return expired.length;
  }

  /**
   * Prolonger une session anonyme (appelé à chaque action)
   */
  async renewSession(sessionId: string): Promise<void> {
    await this.prisma.favoriteSession.update({
      where: { sessionId },
      data: { expiresAt: new Date(Date.now() + this.SESSION_TTL * 1000) },
    });
  }
}
