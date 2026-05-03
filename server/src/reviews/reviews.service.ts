import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { AppEventsService } from '@/common/events/app-events.service';
import { PrismaService } from '@/database/prisma.service';
import { Prisma, Review, UserRole } from '@prisma/client';
import { RedisService } from '@/cache/redis.service';
import { QueueService } from '@/queue/queue.service';

import {
  ReviewResponseDto,
  ReviewListResponseDto,
  ProductRatingSummaryDto,
} from './dto/review-response.dto';
import {
  CreateReviewDto,
  ReviewQueryDto,
  UpdateReviewDto,
  ModerateReviewDto,
} from './dto';

// ============================================================================
// REVIEWS SERVICE
// Workflow respecté :
// - Seuls les CLIENTs peuvent créer un avis (pas MANAGER ni ADMIN)
// - Un seul avis par client par produit
// - Produit vérifié actif + manager actif + company active avant création
// - Modification : auteur (CLIENT) ou ADMIN uniquement
// - Suppression : auteur (CLIENT) ou ADMIN uniquement
// - Masquage : ADMIN uniquement — recalcul note déclenché
// - Likes : authentifié uniquement, pas son propre avis, toggle (like/unlike)
// - Note produit : recalcul après chaque création/modification/suppression/masquage
// - Note company : moyenne des moyennes produits ayant au moins 1 avis visible
// - Visibilité publique : produit + manager + company tous actifs + isVisible true
// - Manager : lecture seule sur ses propres produits uniquement
// - Admin : voit tout y compris avis masqués
// ============================================================================

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==========================================================================
  // CRÉATION
  // ==========================================================================

  /**
   * Créer un avis — CLIENT uniquement
   * - Vérifie règle visibilité complète du produit
   * - Un seul avis par client par produit (contrainte unique Prisma)
   * - Transaction atomique : création + recalcul note produit + recalcul note company
   * - Post-transaction asynchrone : queue traitement
   */
  async create(
    createDto: CreateReviewDto,
    userId: string,
    userRole: UserRole,
  ): Promise<ReviewResponseDto> {
    // Seul le CLIENT peut créer un avis
    if (userRole !== UserRole.CLIENT) {
      throw new ForbiddenException('Seuls les clients peuvent laisser un avis');
    }

    // Vérifier la règle de visibilité complète du produit
    const product = await this.prisma.product.findUnique({
      where: { id: createDto.productId },
      include: {
        managerProfile: {
          select: {
            isActive: true,
            companyIsActive: true,
          },
        },
      },
    });

    if (
      !product ||
      !product.isActive ||
      product.isDeleted ||
      !product.managerProfile?.isActive ||
      !product.managerProfile?.companyIsActive
    ) {
      throw new NotFoundException('Produit non trouvé ou non disponible');
    }

    // Transaction atomique : création + mise à jour stats
    const result = await this.prisma.$transaction(async (tx) => {
      // Vérifier unicité (double sécurité avec la contrainte Prisma @@unique)
      const existing = await tx.review.findUnique({
        where: { userId_productId: { userId, productId: createDto.productId } },
      });

      if (existing) {
        throw new ConflictException('Vous avez déjà évalué ce produit');
      }

      const review = await tx.review.create({
        data: {
          userId,
          productId: createDto.productId,
          rating: createDto.rating,
          title: createDto.title ?? null,
          comment: createDto.comment ?? null,
        },
        include: {
          user: { select: { firstName: true, lastName: true } },
        },
      });

      // Recalcul note produit + note company dans la même transaction
      await this.updateProductRatingTx(tx, createDto.productId);

      return review;
    });

    // Invalider le cache
    await this.invalidateReviewsCache(createDto.productId);

    // Queue asynchrone post-création
    await this.queueService.addCriticalJob(
      {
        type: 'REVIEW_PROCESSING',
        reviewId: result.id,
        productId: createDto.productId,
        userId,
        rating: createDto.rating,
      },
      3,
    );

    // WebSocket — émettre sur la room du produit et la room company
    const mapped = this.mapToResponse(result);
    this.appEvents.emitReviews({
      type: 'review:created',
      review: mapped,
      productId: createDto.productId,
      managerProfileId: product.managerProfileId,
    });

    this.logger.log(
      `Avis créé: ${result.id} pour produit ${createDto.productId}`,
    );
    return mapped;
  }

  // ==========================================================================
  // LECTURE
  // ==========================================================================

  /**
   * Liste tous les avis — ADMIN uniquement
   * Retourne les avis masqués inclus (admin voit tout)
   */
  async findAll(query: ReviewQueryDto): Promise<ReviewListResponseDto> {
    const {
      page = 1,
      limit = 10,
      productId,
      userId,
      minRating,
      isVerified,
      isVisible,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ReviewWhereInput = {};
    if (productId) where.productId = productId;
    if (userId) where.userId = userId;
    if (minRating) where.rating = { gte: minRating };
    if (isVerified !== undefined) where.isVerified = isVerified;
    if (isVisible !== undefined) where.isVisible = isVisible;
    // Admin voit tout — pas de filtre isVisible forcé ici

    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: data.map((r) => this.mapToResponse(r)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Mes avis — CLIENT uniquement
   * Retourne les avis de l'utilisateur y compris ceux masqués par l'admin
   * (le client voit ses propres avis même masqués)
   */
  async findMyReviews(
    userId: string,
    query: ReviewQueryDto,
  ): Promise<ReviewListResponseDto> {
    const { page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ReviewWhereInput = { userId };
    // Pas de filtre isVisible : le client voit ses propres avis masqués

    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: data.map((r) => this.mapToResponse(r)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Avis d'un produit — PUBLIC
   * Filtre : isVisible true + produit + manager + company actifs
   */
  async findByProduct(productId: string): Promise<ReviewResponseDto[]> {
    // Vérifier la règle de visibilité complète du produit
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        managerProfile: {
          select: { isActive: true, companyIsActive: true },
        },
      },
    });

    if (
      !product ||
      !product.isActive ||
      product.isDeleted ||
      !product.managerProfile?.isActive ||
      !product.managerProfile?.companyIsActive
    ) {
      // Produit invisible — retourner liste vide sans exposer la raison
      return [];
    }

    const cacheKey = `reviews:product:${productId}`;
    const cached = await this.redisService.get<ReviewResponseDto[]>(cacheKey);
    if (cached) return cached;

    const reviews = await this.prisma.review.findMany({
      where: { productId, isVisible: true },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true } },
        reviewLikes: { select: { userId: true } },
      },
    });

    const result = reviews.map((r) => this.mapToResponse(r));
    await this.redisService.set(cacheKey, result, 600);
    return result;
  }

  /**
   * Avis d'un produit — MANAGER
   * Seuls les produits qui lui appartiennent
   */
  async findByProductForManager(
    productId: string,
    managerProfileId: string,
  ): Promise<ReviewResponseDto[]> {
    // Vérifier que le produit appartient au manager
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { managerProfileId: true },
    });

    if (!product || product.managerProfileId !== managerProfileId) {
      throw new ForbiddenException('Ce produit ne vous appartient pas');
    }

    // Manager ne voit pas les avis masqués par l'admin
    const reviews = await this.prisma.review.findMany({
      where: { productId, isVisible: true },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true } },
      },
    });

    return reviews.map((r) => this.mapToResponse(r));
  }

  /**
   * Détail d'un avis
   */
  async findOne(id: string): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: { select: { firstName: true, lastName: true } },
      },
    });

    if (!review) throw new NotFoundException('Avis non trouvé');
    return this.mapToResponse(review);
  }

  /**
   * Vérifier si un utilisateur a déjà évalué un produit
   */
  async hasReviewed(
    userId: string,
    productId: string,
  ): Promise<{ hasReviewed: boolean; reviewId?: string }> {
    const review = await this.prisma.review.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    return { hasReviewed: !!review, reviewId: review?.id };
  }

  /**
   * Résumé des notes d'un produit — PUBLIC
   * Filtre règle de visibilité complète
   */
  async getProductRatingSummary(
    productId: string,
  ): Promise<ProductRatingSummaryDto> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        managerProfile: {
          select: { isActive: true, companyIsActive: true },
        },
      },
    });

    if (
      !product ||
      !product.isActive ||
      product.isDeleted ||
      !product.managerProfile?.isActive ||
      !product.managerProfile?.companyIsActive
    ) {
      return {
        productId,
        averageRating: 0,
        totalReviews: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
    }

    const reviews = await this.prisma.review.findMany({
      where: { productId, isVisible: true },
      select: { rating: true },
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
        : 0;

    const distribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    reviews.forEach((r) => {
      distribution[r.rating]++;
    });

    return {
      productId,
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews,
      distribution,
    };
  }

  // ==========================================================================
  // MODIFICATION
  // ==========================================================================

  /**
   * Modifier un avis — auteur (CLIENT) ou ADMIN uniquement
   * MANAGER interdit
   */
  async update(
    id: string,
    updateDto: UpdateReviewDto,
    userId: string,
    userRole: UserRole,
  ): Promise<ReviewResponseDto> {
    // MANAGER ne peut pas modifier un avis
    if (userRole === UserRole.MANAGER) {
      throw new ForbiddenException(
        'Les managers ne peuvent pas modifier les avis',
      );
    }

    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Avis non trouvé');

    // CLIENT ne peut modifier que son propre avis
    if (userRole === UserRole.CLIENT && review.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que vos propres avis',
      );
    }

    const data: Prisma.ReviewUpdateInput = {};
    if (updateDto.rating !== undefined) data.rating = updateDto.rating;
    if (updateDto.title !== undefined) data.title = updateDto.title ?? null;
    if (updateDto.comment !== undefined)
      data.comment = updateDto.comment ?? null;

    const updated = await this.prisma.$transaction(async (tx) => {
      const reviewUpdated = await tx.review.update({
        where: { id },
        data,
        include: { user: { select: { firstName: true, lastName: true } } },
      });

      // Recalcul note produit + note company
      await this.updateProductRatingTx(tx, review.productId);

      return reviewUpdated;
    });

    await this.invalidateReviewsCache(review.productId);

    const mapped = this.mapToResponse(updated);
    const product = await this.prisma.product.findUnique({
      where: { id: review.productId },
      select: { managerProfileId: true },
    });
    this.appEvents.emitReviews({
      type: 'review:updated',
      review: mapped,
      productId: review.productId,
      managerProfileId: product?.managerProfileId ?? '',
    });

    this.logger.log(`Avis mis à jour: ${id}`);
    return mapped;
  }

  /**
   * Modérer un avis — ADMIN uniquement
   * Masquer/démasquer un avis déclenche le recalcul de la note
   * car la note n'agrège que les avis visibles
   */
  async moderate(
    id: string,
    moderateDto: ModerateReviewDto,
  ): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Avis non trouvé');

    const updated = await this.prisma.$transaction(async (tx) => {
      const reviewUpdated = await tx.review.update({
        where: { id },
        data: {
          isVerified: moderateDto.isVerified,
          isVisible: moderateDto.isVisible,
        },
        include: { user: { select: { firstName: true, lastName: true } } },
      });

      // Masquer/démasquer change isVisible donc impacte la note moyenne
      // car updateProductRatingTx filtre sur isVisible: true
      if (moderateDto.isVisible !== undefined) {
        await this.updateProductRatingTx(tx, review.productId);
      }

      return reviewUpdated;
    });

    await this.invalidateReviewsCache(review.productId);

    const mapped = this.mapToResponse(updated);
    const product = await this.prisma.product.findUnique({
      where: { id: review.productId },
      select: { managerProfileId: true },
    });
    this.appEvents.emitReviews({
      type: 'review:updated',
      review: mapped,
      productId: review.productId,
      managerProfileId: product?.managerProfileId ?? '',
    });

    this.logger.log(`Avis modéré: ${id}`);
    return mapped;
  }

  // ==========================================================================
  // SUPPRESSION
  // ==========================================================================

  /**
   * Supprimer un avis — auteur (CLIENT) ou ADMIN uniquement
   * MANAGER interdit
   */
  async remove(id: string, userId: string, userRole: UserRole): Promise<void> {
    // MANAGER ne peut pas supprimer un avis
    if (userRole === UserRole.MANAGER) {
      throw new ForbiddenException(
        'Les managers ne peuvent pas supprimer les avis',
      );
    }

    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Avis non trouvé');

    // CLIENT ne peut supprimer que son propre avis
    if (userRole === UserRole.CLIENT && review.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez supprimer que vos propres avis',
      );
    }

    const productId = review.productId;
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { managerProfileId: true },
    });

    await this.prisma.$transaction(async (tx) => {
      // Supprimer d'abord les likes liés à cet avis
      await tx.reviewLike.deleteMany({ where: { reviewId: id } });

      await tx.review.delete({ where: { id } });

      // Recalcul note produit + note company
      await this.updateProductRatingTx(tx, productId);
    });

    await this.invalidateReviewsCache(productId);
    this.appEvents.emitReviews({
      type: 'review:deleted',
      reviewId: id,
      productId,
      managerProfileId: product?.managerProfileId ?? '',
    });

    this.logger.log(`Avis supprimé: ${id}`);
  }

  // ==========================================================================
  // LIKES — authentifié uniquement, pas son propre avis, toggle
  // ==========================================================================

  /**
   * Toggle like sur un avis — utilisateur authentifié uniquement
   * - Interdit de liker son propre avis
   * - Si déjà liké → unlike
   * - Si pas liké → like
   * Retourne l'état après l'opération
   */
  async toggleLike(
    reviewId: string,
    userId: string,
  ): Promise<{ liked: boolean; likeCount: number }> {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) throw new NotFoundException('Avis non trouvé');

    // Interdit de liker un avis masqué
    if (!review.isVisible) {
      throw new NotFoundException('Avis non trouvé');
    }

    // Interdit de liker son propre avis
    if (review.userId === userId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas liker votre propre avis',
      );
    }

    const existingLike = await this.prisma.reviewLike.findUnique({
      where: { reviewId_userId: { reviewId, userId } },
    });

    let liked: boolean;
    let updatedReview: { likeCount: number };

    if (existingLike) {
      // Unlike : retirer le like
      await this.prisma.$transaction(async (tx) => {
        await tx.reviewLike.delete({
          where: { reviewId_userId: { reviewId, userId } },
        });
        updatedReview = await tx.review.update({
          where: { id: reviewId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        });
      });
      liked = false;
    } else {
      // Like : ajouter le like
      await this.prisma.$transaction(async (tx) => {
        await tx.reviewLike.create({ data: { reviewId, userId } });
        updatedReview = await tx.review.update({
          where: { id: reviewId },
          data: { likeCount: { increment: 1 } },
          select: { likeCount: true },
        });
      });
      liked = true;
    }

    return { liked, likeCount: updatedReview!.likeCount };
  }

  // ==========================================================================
  // NOTES — calculs internes
  // ==========================================================================

  /**
   * Recalcul note moyenne produit dans une transaction
   * Agrège uniquement les avis isVisible: true
   * Puis déclenche le recalcul note company
   */
  private async updateProductRatingTx(
    tx: Prisma.TransactionClient,
    productId: string,
  ): Promise<void> {
    const result = await tx.review.aggregate({
      where: { productId, isVisible: true },
      _count: { rating: true },
      _avg: { rating: true },
    });

    const averageRating = result._avg.rating ?? 0;
    const reviewCount = result._count.rating;

    await tx.product.update({
      where: { id: productId },
      data: {
        averageRating: Math.round(averageRating * 10) / 10,
        reviewCount,
      },
    });

    // WebSocket — notifier la mise à jour de la note produit
    this.appEvents.emitReviews({
      type: 'rating:updated',
      productId,
      ratingData: {
        averageRating: Math.round(averageRating * 10) / 10,
        reviewCount,
      },
    });

    // Recalcul note company après mise à jour note produit
    await this.updateCompanyRatingTx(tx, productId);
  }

  /**
   * Recalcul note moyenne company dans une transaction
   * Moyenne des moyennes des produits ayant au moins 1 avis visible
   * Neutralise le biais de volume (un produit = un vote quelle que soit sa popularité)
   */
  private async updateCompanyRatingTx(
    tx: Prisma.TransactionClient,
    productId: string,
  ): Promise<void> {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { managerProfileId: true },
    });

    if (!product?.managerProfileId) return;

    const companyRating = await tx.product.aggregate({
      where: {
        managerProfileId: product.managerProfileId,
        isActive: true,
        isDeleted: false,
        reviewCount: { gt: 0 }, // Seuls les produits avec au moins 1 avis visible
      },
      _avg: { averageRating: true },
      _count: { id: true },
    });

    const companyAverageRating = companyRating._avg.averageRating ?? 0;
    const ratedProductCount = companyRating._count.id;

    await tx.managerProfile.update({
      where: { id: product.managerProfileId },
      data: {
        averageRating: Math.round(companyAverageRating * 10) / 10,
        ratedProductCount,
      },
    });

    // WebSocket — notifier la mise à jour de la note company
    this.appEvents.emitReviews({
      type: 'company:rating_updated',
      managerProfileId: product.managerProfileId,
      ratingData: {
        averageRating: Math.round(companyAverageRating * 10) / 10,
        ratedProductCount,
      },
    });
  }

  /**
   * Note moyenne d'une company — lecture publique
   */
  async getCompanyRating(managerProfileId: string): Promise<{
    averageRating: number;
    ratedProductCount: number;
    totalProductCount: number;
  }> {
    const [ratingResult, totalCount] = await Promise.all([
      this.prisma.product.aggregate({
        where: {
          managerProfileId,
          isActive: true,
          isDeleted: false,
          reviewCount: { gt: 0 },
        },
        _avg: { averageRating: true },
        _count: { id: true },
      }),
      this.prisma.product.count({
        where: { managerProfileId, isActive: true, isDeleted: false },
      }),
    ]);

    return {
      averageRating:
        Math.round((ratingResult._avg.averageRating ?? 0) * 10) / 10,
      ratedProductCount: ratingResult._count.id,
      totalProductCount: totalCount,
    };
  }

  // ==========================================================================
  // UTILITAIRES
  // ==========================================================================

  /**
   * Invalider tout le cache reviews d'un produit via pattern
   */
  private async invalidateReviewsCache(productId: string): Promise<void> {
    await this.redisService.delPattern(`reviews:*:${productId}*`);
    await this.redisService.del(`reviews:product:${productId}`);
    this.logger.log(`Cache reviews invalidé pour produit ${productId}`);
  }

  /**
   * Mapper Review vers ReviewResponseDto
   */
  private mapToResponse(
    review: Review & {
      user?: { firstName: string; lastName: string };
      reviewLikes?: { userId: string }[];
    },
  ): ReviewResponseDto {
    return {
      id: review.id,
      userId: review.userId,
      productId: review.productId,
      rating: review.rating,
      title: review.title ?? undefined,
      comment: review.comment ?? undefined,
      isVerified: review.isVerified,
      isVisible: review.isVisible,
      likeCount: review.likeCount,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      userFirstName: review.user?.firstName,
      userLastName: review.user?.lastName,
    };
  }
}
