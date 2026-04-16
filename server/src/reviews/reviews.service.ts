import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Prisma, Review } from '@prisma/client';
import { RedisService } from '../cache/redis.service';
import { QueueService } from '../queue/queue.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto, ModerateReviewDto } from './dto/update-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import {
  ReviewResponseDto,
  ReviewListResponseDto,
  ProductRatingSummaryDto,
} from './dto/review-response.dto';
import { UserRole } from '@prisma/client';

interface ProductWithRelations {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  managerProfile?: {
    user?: {
      isActive: boolean;
    };
  };
}

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
  ) {}

  /**
   * Créer un avis avec cache et queue optimisés
   * - Un utilisateur ne peut créer qu'un avis par produit
   * - Vérifie que le produit existe et est actif
   */
  async create(
    createDto: CreateReviewDto,
    userId: string,
  ): Promise<ReviewResponseDto> {
    // Vérifier le cache pour le produit
    const productCacheKey = `product:${createDto.productId}`;
    const cachedProduct =
      await this.redisService.get<ProductWithRelations>(productCacheKey);

    let product = cachedProduct;
    if (!cachedProduct) {
      product = await this.prisma.product.findUnique({
        where: { id: createDto.productId },
        include: {
          managerProfile: {
            include: { user: { select: { isActive: true } } },
          },
        },
      });
      if (product) {
        // Mettre en cache pour 30 minutes
        await this.redisService.set(productCacheKey, product, 1800);
      }
    }

    if (
      !product ||
      !product.isActive ||
      product.isDeleted ||
      !product.managerProfile?.user?.isActive
    ) {
      throw new NotFoundException('Produit non trouvé ou non disponible');
    }

    // Transaction: créer l'avis + mettre à jour les stats du produit
    const result = await this.prisma.$transaction(async (tx) => {
      // Vérifier si l'utilisateur a déjà un avis sur ce produit
      const existingReview = await tx.review.findUnique({
        where: {
          userId_productId: {
            userId,
            productId: createDto.productId,
          },
        },
      });

      if (existingReview) {
        throw new ConflictException('Vous avez déjà évalué ce produit');
      }

      // Créer l'avis
      const review = await tx.review.create({
        data: {
          userId,
          productId: createDto.productId,
          rating: createDto.rating,
          title: createDto.title ?? null,
          comment: createDto.comment ?? null,
          // isVerified et isVisible utilisent les defaults Prisma (@default)
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      // Mettre à jour la note moyenne du produit via agrégation SQL
      await this.updateProductRatingTx(tx, createDto.productId);

      return review;
    });

    // Mettre en queue le traitement post-création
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

    // Invalider le cache après création
    await this.invalidateReviewsCache(createDto.productId);

    this.logger.log(
      `Avis créé: ${result.id} pour produit ${createDto.productId}`,
    );
    return this.mapToResponse(result);
  }

  /**
   * Liste des avis avec filtres et cache intelligent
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

    // 🔑 Clé de cache spécifique à la requête
    const cacheKey = this.generateCacheKey(query);

    // ✅ Cache uniquement pour les pages populaires (produits vedettes)
    const shouldCache =
      productId && page === 1 && limit <= 20 && !userId && !minRating;

    if (shouldCache) {
      const cached =
        await this.redisService.get<ReviewListResponseDto>(cacheKey);
      if (cached) {
        this.logger.log(`Reviews list cache HIT for product ${productId}`);
        return cached;
      }
    }

    const where: Prisma.ReviewWhereInput = {};

    if (productId) {
      where.productId = productId;
    }

    if (userId) {
      where.userId = userId;
    }

    if (minRating) {
      where.rating = { gte: minRating };
    }

    if (isVerified !== undefined) {
      where.isVerified = isVerified;
    }

    if (isVisible !== undefined) {
      where.isVisible = isVisible;
    }

    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    const result: ReviewListResponseDto = {
      data: data.map((review) => this.mapToResponse(review)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    // 💾 Mettre en cache pour 10 minutes (produits populaires)
    if (shouldCache) {
      await this.redisService.set(cacheKey, result, 600);
      this.logger.log(`Reviews list cached for product ${productId}`);
    }

    return result;
  }

  /**
   * Trouver un avis par ID
   */
  async findOne(id: string): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException('Avis non trouvé');
    }

    return this.mapToResponse(review);
  }

  /**
   * Mettre à jour un avis (par l'auteur ou admin)
   */
  async update(
    id: string,
    updateDto: UpdateReviewDto,
    userId: string,
    userRole: UserRole,
  ): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Avis non trouvé');
    }

    // Seul l'auteur ou l'admin peut modifier
    if (userRole !== UserRole.ADMIN && review.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que vos propres avis',
      );
    }

    // Construire l'objet data uniquement avec les champs définis (aligné Prisma)
    const data: Prisma.ReviewUpdateInput = {};
    if (updateDto.rating !== undefined) data.rating = updateDto.rating;
    if (updateDto.title !== undefined) data.title = updateDto.title ?? null;
    if (updateDto.comment !== undefined)
      data.comment = updateDto.comment ?? null;

    // Transaction: update avis + recalculer stats produit
    const updated = await this.prisma.$transaction(async (tx) => {
      const reviewUpdated = await tx.review.update({
        where: { id },
        data,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      // Mettre à jour la note moyenne du produit
      await this.updateProductRatingTx(tx, review.productId);

      return reviewUpdated;
    });

    // Invalider le cache après mise à jour
    await this.invalidateReviewsCache(review.productId);

    this.logger.log(`Avis mis à jour: ${id}`);
    return this.mapToResponse(updated);
  }

  /**
   * Modérer un avis (admin uniquement)
   */
  async moderate(
    id: string,
    moderateDto: ModerateReviewDto,
  ): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Avis non trouvé');
    }

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        isVerified: moderateDto.isVerified,
        isVisible: moderateDto.isVisible,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    this.logger.log(`Avis modéré: ${id}`);
    return this.mapToResponse(updated);
  }

  /**
   * Supprimer un avis (par l'auteur ou admin)
   */
  async remove(id: string, userId: string, userRole: UserRole): Promise<void> {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Avis non trouvé');
    }

    // Seul l'auteur ou l'admin peut supprimer
    if (userRole !== UserRole.ADMIN && review.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez supprimer que vos propres avis',
      );
    }

    const productId = review.productId;

    // Transaction: supprimer l'avis + recalculer stats
    await this.prisma.$transaction(async (tx) => {
      await tx.review.delete({
        where: { id },
      });

      // Mettre à jour la note moyenne du produit
      await this.updateProductRatingTx(tx, productId);
    });

    // Invalider le cache après suppression
    await this.invalidateReviewsCache(productId);

    this.logger.log(`Avis supprimé: ${id}`);
  }

  /**
   * Obtenir les avis d'un produit (publique)
   */
  async findByProduct(productId: string): Promise<ReviewResponseDto[]> {
    const reviews = await this.prisma.review.findMany({
      where: {
        productId,
        isVisible: true,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return reviews.map((review) => this.mapToResponse(review));
  }

  /**
   * Obtenir le résumé des notes d'un produit
   */
  async getProductRatingSummary(
    productId: string,
  ): Promise<ProductRatingSummaryDto> {
    const reviews = await this.prisma.review.findMany({
      where: {
        productId,
        isVisible: true,
      },
      select: {
        rating: true,
      },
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
    reviews.forEach((review) => {
      distribution[review.rating]++;
    });

    return {
      productId,
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews,
      distribution,
    };
  }

  /**
   * Aimer un avis
   */
  async likeReview(id: string): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Avis non trouvé');
    }

    const updated = await this.prisma.review.update({
      where: { id },
      data: { likes: { increment: 1 } },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return this.mapToResponse(updated);
  }

  /**
   * Vérifier si un utilisateur a déjà un avis sur un produit
   */
  async hasReviewed(
    userId: string,
    productId: string,
  ): Promise<{ hasReviewed: boolean; reviewId?: string }> {
    const review = await this.prisma.review.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    return {
      hasReviewed: !!review,
      reviewId: review?.id,
    };
  }

  /**
   * Version transactionnelle de updateProductRating pour utiliser dans $transaction
   */
  private async updateProductRatingTx(
    tx: Prisma.TransactionClient,
    productId: string,
  ): Promise<void> {
    const result = await tx.review.aggregate({
      where: {
        productId,
        isVisible: true,
      },
      _avg: { rating: true },
      _count: { rating: true },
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
  }

  /**
   * Méthode pour générer une clé de cache unique
   */
  private generateCacheKey(query: ReviewQueryDto): string {
    const { page, limit, productId, userId, minRating, isVerified, isVisible } =
      query;
    return `reviews:list:${productId || 'all'}:p${page}:l${limit}:u${userId || 'none'}:r${minRating || 'any'}:v${isVerified ?? 'any'}:vis${isVisible ?? 'any'}`;
  }

  /**
   * Invalider le cache quand un avis est créé/modifié/supprimé
   */
  private async invalidateReviewsCache(productId?: string): Promise<void> {
    if (productId) {
      // Invalider les clés de cache courantes pour le produit
      const commonKeys = [
        `reviews:list:${productId}:p1:l10`,
        `reviews:list:${productId}:p1:l20`,
        `reviews:list:${productId}:p1:l50`,
      ];

      for (const key of commonKeys) {
        await this.redisService.del(key);
      }

      this.logger.log(`Reviews cache invalidated for product ${productId}`);
    }
  }

  /**
   * Mapper Review vers ReviewResponseDto
   */
  private mapToResponse(
    review: Review & { user?: { firstName: string; lastName: string } },
  ): ReviewResponseDto {
    return {
      id: review.id,
      userId: review.userId,
      productId: review.productId,
      rating: review.rating,
      title: review.title || undefined,
      comment: review.comment || undefined,
      isVerified: review.isVerified,
      isVisible: review.isVisible,
      likes: review.likes,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      userFirstName: review.user?.firstName,
      userLastName: review.user?.lastName,
    };
  }
}
