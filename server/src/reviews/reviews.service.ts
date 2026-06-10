// reviews.service.ts
// ============================================================================
// REVIEWS SERVICE - Version avec types Prisma natifs
// ============================================================================

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import {
  AppEventsService,
  ReviewWithRelations,
} from '@/common/events/app-events.service';
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/cache/redis.service';
import { CurrentUser } from '@/interfaces/current-user.interface';
import { Review, Prisma, UserRole } from '@prisma/client';

import {
  CreateReviewDto,
  ModerateReviewDto,
  ProductRatingSummaryDto,
  ReviewListResponseDto,
  ReviewQueryDto,
  ReviewResponseDto,
  UpdateReviewDto,
} from './dto';

const CACHE_TTL = 300;

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==========================================================================
  // CREATE
  // ==========================================================================

  async create(
    dto: CreateReviewDto,
    user: CurrentUser,
  ): Promise<ReviewResponseDto> {
    const activeUser = await this.prisma.user.findFirst({
      where: { id: user.id, isActive: true, isDeleted: false },
    });
    if (!activeUser) {
      throw new ForbiddenException(
        "Compte inactif, vous ne pouvez pas laisser d'avis",
      );
    }

    const recentReview = await this.prisma.review.findFirst({
      where: {
        userId: user.id,
        productId: dto.productId,
        createdAt: { gte: new Date(Date.now() - 10 * 1000) },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentReview && recentReview.rating === dto.rating) {
      this.logger.debug(`Returning existing recent review ${recentReview.id}`);
      const fullReview = await this.prisma.review.findUnique({
        where: { id: recentReview.id },
        include: { user: { select: { firstName: true, lastName: true } } },
      });
      return this.mapToResponse(fullReview!);
    }

    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, isActive: true, isDeleted: false },
      select: {
        id: true,
        name: true,
        managerProfileId: true,
        managerProfile: { select: { id: true } },
      },
    });

    if (!product) throw new NotFoundException('Produit non trouvé');

    const hasPurchased = await this.prisma.orderItem.findFirst({
      where: {
        productId: dto.productId,
        order: {
          clientId: user.id,
          orderStatus: 'DELIVERED',
          paymentStatus: 'PAID',
          deletedAt: null,
        },
      },
    });

    if (!hasPurchased) {
      throw new ForbiddenException(
        'Vous ne pouvez laisser un avis que sur un produit que vous avez acheté et reçu.',
      );
    }

    const existing = await this.prisma.review.findUnique({
      where: {
        userId_productId: { userId: user.id, productId: dto.productId },
      },
    });
    if (existing) {
      throw new ConflictException(
        'Vous avez déjà laissé un avis sur ce produit.',
      );
    }

    const review = await this.prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          userId: user.id,
          productId: dto.productId,
          rating: dto.rating,
          title: dto.title,
          comment: dto.comment,
          isVisible: true,
          isVerified: true,
        },
        include: { user: { select: { firstName: true, lastName: true } } },
      });

      await this.updateProductRatingTx(tx, dto.productId, user.id);
      return created;
    });

    await this.invalidateReviewsCache(dto.productId);

    const managerProfileId = product.managerProfileId;
    if (managerProfileId) {
      this.updateCompanyRatingAsync(managerProfileId, user.id);
    }

    this.appEvents.emitReviews({
      type: 'review:created',
      review: review,
      productId: dto.productId,
      managerProfileId: managerProfileId || 'unknown',
      triggeredBy: user.id,
    });

    return this.mapToResponse(review);
  }

  // ==========================================================================
  // FIND ALL (MANAGER/ADMIN)
  // ==========================================================================

  async findAll(
    query: ReviewQueryDto,
    user: CurrentUser,
  ): Promise<ReviewListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where = this.buildAdminManagerWhere(query, user);

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: { user: { select: { firstName: true, lastName: true } } },
        orderBy: this.buildOrderBy(query),
        skip,
        take: limit,
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: reviews.map((r) => this.mapToResponse(r)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ==========================================================================
  // FIND MY REVIEWS (CLIENT)
  // ==========================================================================

  async findMyReviews(
    query: ReviewQueryDto,
    user: CurrentUser,
  ): Promise<ReviewListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = { userId: user.id };

    if (query.productId) where['productId'] = query.productId;
    if (query.minRating || query.maxRating) {
      where['rating'] = {
        ...(query.minRating ? { gte: query.minRating } : {}),
        ...(query.maxRating ? { lte: query.maxRating } : {}),
      };
    }

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: { user: { select: { firstName: true, lastName: true } } },
        orderBy: this.buildOrderBy(query),
        skip,
        take: limit,
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: reviews.map((r) => this.mapToResponse(r)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ==========================================================================
  // FIND BY PRODUCT (public)
  // ==========================================================================

  async findByProduct(
    productId: string,
    query: ReviewQueryDto,
  ): Promise<ReviewListResponseDto> {
    const cacheKey = `reviews:product:${productId}:p${query.page}:l${query.limit}:s${query.sortBy}:${query.sortOrder}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached as string) as ReviewListResponseDto;

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {
      productId,
      isVisible: true,
      product: { deletedAt: null },
    };

    if (query.minRating || query.maxRating) {
      where['rating'] = {
        ...(query.minRating ? { gte: query.minRating } : {}),
        ...(query.maxRating ? { lte: query.maxRating } : {}),
      };
    }

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: { user: { select: { firstName: true, lastName: true } } },
        orderBy: this.buildOrderBy(query),
        skip,
        take: limit,
      }),
      this.prisma.review.count({ where }),
    ]);

    const result: ReviewListResponseDto = {
      data: reviews.map((r) => this.mapToResponse(r)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), CACHE_TTL);
    return result;
  }

  // ==========================================================================
  // FIND BY PRODUCT FOR MANAGER
  // ==========================================================================

  async findByProductForManager(
    productId: string,
    query: ReviewQueryDto,
    user: CurrentUser,
  ): Promise<ReviewListResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        managerProfileId: user.managerProfileId,
        deletedAt: null,
      },
    });
    if (!product)
      throw new NotFoundException(
        'Product not found or does not belong to your company.',
      );

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = { productId };

    if (query.isVisible !== undefined) where['isVisible'] = query.isVisible;
    if (query.minRating || query.maxRating) {
      where['rating'] = {
        ...(query.minRating ? { gte: query.minRating } : {}),
        ...(query.maxRating ? { lte: query.maxRating } : {}),
      };
    }

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: { user: { select: { firstName: true, lastName: true } } },
        orderBy: this.buildOrderBy(query),
        skip,
        take: limit,
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: reviews.map((r) => this.mapToResponse(r)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ==========================================================================
  // FIND ONE
  // ==========================================================================

  async findOne(id: string, user: CurrentUser): Promise<ReviewResponseDto> {
    const where: Record<string, unknown> = { id };

    if (user.role === 'CLIENT') where['isVisible'] = true;
    if (user.role === 'MANAGER') {
      where['product'] = {
        managerProfileId: user.managerProfileId,
        deletedAt: null,
      };
    }

    const review = await this.prisma.review.findFirst({
      where,
      include: { user: { select: { firstName: true, lastName: true } } },
    });
    if (!review) throw new NotFoundException('Review not found.');
    return this.mapToResponse(review);
  }

  // ==========================================================================
  // HAS REVIEWED
  // ==========================================================================

  async hasReviewed(
    productId: string,
    user: CurrentUser,
  ): Promise<{ hasReviewed: boolean }> {
    const review = await this.prisma.review.findUnique({
      where: {
        userId_productId: { userId: user.id, productId },
        product: { deletedAt: null },
      },
      select: { id: true },
    });
    return { hasReviewed: !!review };
  }

  // ==========================================================================
  // GET PRODUCT RATING SUMMARY
  // ==========================================================================

  async getProductRatingSummary(
    productId: string,
  ): Promise<ProductRatingSummaryDto> {
    const cacheKey = `reviews:summary:${productId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached as string) as ProductRatingSummaryDto;

    const reviews = await this.prisma.review.findMany({
      where: { productId, isVisible: true, product: { deletedAt: null } },
      select: { rating: true },
    });

    const reviewCount = reviews.length;
    const distribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    let ratingSum = 0;

    for (const r of reviews) {
      distribution[r.rating] = (distribution[r.rating] ?? 0) + 1;
      ratingSum += r.rating;
    }

    const averageRating = reviewCount > 0 ? ratingSum / reviewCount : 0;

    const result: ProductRatingSummaryDto = {
      productId,
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews: reviewCount,
      distribution,
    };

    await this.redis.set(cacheKey, JSON.stringify(result), CACHE_TTL);
    return result;
  }

  // ==========================================================================
  // UPDATE
  // ==========================================================================

  async update(
    id: string,
    dto: UpdateReviewDto,
    user: CurrentUser,
  ): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findFirst({
      where: { id, userId: user.id },
      select: { productId: true, rating: true, title: true, comment: true },
    });
    if (!review) throw new NotFoundException('Review not found.');

    const hasChanges = this.hasReviewChanges(review, dto);
    if (!hasChanges) {
      this.logger.debug(
        `No changes detected for review ${id}, returning existing`,
      );
      const existingReview = await this.prisma.review.findFirst({
        where: { id },
        include: { user: { select: { firstName: true, lastName: true } } },
      });
      return this.mapToResponse(existingReview!);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.review.update({
        where: { id },
        data: {
          ...(dto.rating !== undefined && { rating: dto.rating }),
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.comment !== undefined && { comment: dto.comment }),
        },
        include: { user: { select: { firstName: true, lastName: true } } },
      });

      await this.updateProductRatingTx(tx, review.productId, user.id);
      return saved;
    });

    await this.invalidateReviewsCache(review.productId);

    const product = await this.prisma.product.findUnique({
      where: { id: review.productId },
      select: { managerProfileId: true },
    });
    const managerProfileId = product?.managerProfileId || 'unknown';

    this.updateCompanyRatingAsync(managerProfileId, user.id);

    this.appEvents.emitReviews({
      type: 'review:updated',
      review: updated,
      productId: review.productId,
      managerProfileId,
      triggeredBy: user.id,
    });

    return this.mapToResponse(updated);
  }

  // ==========================================================================
  // MODERATE (ADMIN)
  // ==========================================================================

  async moderate(
    id: string,
    dto: ModerateReviewDto,
    user: CurrentUser,
  ): Promise<ReviewResponseDto> {
    const review = await this.prisma.review.findUnique({
      where: { id },
      select: { productId: true },
    });
    if (!review) throw new NotFoundException('Review not found.');

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.review.update({
        where: { id },
        data: {
          isVisible: dto.isVisible,
          moderatedAt: new Date(),
          moderatedBy: user.id,
        },
        include: { user: { select: { firstName: true, lastName: true } } },
      });

      await this.updateProductRatingTx(tx, review.productId, user.id);
      return saved;
    });

    await this.invalidateReviewsCache(review.productId);

    const product = await this.prisma.product.findUnique({
      where: { id: review.productId },
      select: { managerProfileId: true },
    });
    const managerProfileId = product?.managerProfileId || 'unknown';

    this.updateCompanyRatingAsync(managerProfileId, user.id);

    return this.mapToResponse(updated);
  }

  // ==========================================================================
  // REMOVE
  // ==========================================================================

  async remove(id: string, user: CurrentUser): Promise<void> {
    const where: Record<string, unknown> = { id };
    if (user.role !== 'ADMIN') where['userId'] = user.id;

    const review = await this.prisma.review.findFirst({
      where,
      select: { productId: true },
    });

    if (!review) {
      this.logger.debug(`Review ${id} already deleted, returning early`);
      return;
    }

    const product = await this.prisma.product.findUnique({
      where: { id: review.productId },
      select: { managerProfileId: true },
    });
    const managerProfileId = product?.managerProfileId || 'unknown';

    await this.prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id } });
      await this.updateProductRatingTx(tx, review.productId, user.id);
    });

    await this.invalidateReviewsCache(review.productId);
    this.updateCompanyRatingAsync(managerProfileId, user.id);

    this.appEvents.emitReviews({
      type: 'review:deleted',
      reviewId: id,
      productId: review.productId,
      managerProfileId,
      triggeredBy: user.id,
    });
  }

  // ==========================================================================
  // TOGGLE LIKE
  // ==========================================================================

  async toggleLike(
    id: string,
    user: CurrentUser,
  ): Promise<{ liked: boolean; likeCount: number }> {
    const review = await this.prisma.review.findFirst({
      where: { id, isVisible: true },
      select: { userId: true, likeCount: true, productId: true },
    });
    if (!review) throw new NotFoundException('Review not found.');

    if (review.userId === user.id) {
      throw new BadRequestException('You cannot like your own review.');
    }

    const existingLike = await this.prisma.reviewLike.findUnique({
      where: {
        reviewId_userId: { reviewId: id, userId: user.id },
      },
    });

    if (existingLike) {
      await this.prisma.reviewLike.delete({
        where: { id: existingLike.id },
      });
      await this.prisma.review.update({
        where: { id },
        data: { likeCount: { decrement: 1 } },
      });
      await this.invalidateReviewsCache(review.productId);
      return { liked: false, likeCount: review.likeCount - 1 };
    } else {
      await this.prisma.reviewLike.create({
        data: { reviewId: id, userId: user.id },
      });
      await this.prisma.review.update({
        where: { id },
        data: { likeCount: { increment: 1 } },
      });
      await this.invalidateReviewsCache(review.productId);
      return { liked: true, likeCount: review.likeCount + 1 };
    }
  }

  // ==========================================================================
  // PRIVATE HELPERS
  // ==========================================================================

  private hasReviewChanges(
    review: { rating: number; title: string | null; comment: string | null },
    dto: UpdateReviewDto,
  ): boolean {
    if (dto.rating !== undefined && dto.rating !== review.rating) return true;
    if (dto.title !== undefined && dto.title !== review.title) return true;
    if (dto.comment !== undefined && dto.comment !== review.comment)
      return true;
    return false;
  }

  private async updateProductRatingTx(
    tx: Prisma.TransactionClient,
    productId: string,
    triggeredBy: string,
  ): Promise<void> {
    const agg = await tx.review.aggregate({
      where: { productId, isVisible: true },
      _avg: { rating: true },
      _count: { id: true },
    });

    const averageRating = agg._avg.rating ?? 0;
    const reviewCount = agg._count.id;

    await tx.product.update({
      where: { id: productId },
      data: {
        averageRating: Math.round(averageRating * 10) / 10,
        reviewCount,
      },
    });

    this.appEvents.emitReviews({
      type: 'rating:updated',
      productId,
      ratingData: {
        averageRating: Math.round(averageRating * 10) / 10,
        reviewCount,
      },
      triggeredBy,
    });
  }

  private updateCompanyRatingAsync(
    managerProfileId: string,
    triggeredBy: string,
  ): void {
    this.prisma.product
      .aggregate({
        where: {
          managerProfileId,
          isActive: true,
          deletedAt: null,
          reviewCount: { gt: 0 },
        },
        _avg: { averageRating: true },
        _count: { id: true },
      })
      .then((agg) => {
        const avg = agg._avg.averageRating ?? 0;
        const count = agg._count.id;

        this.appEvents.emitReviews({
          type: 'company:rating_updated',
          managerProfileId,
          ratingData: {
            averageRating: Math.round(avg * 10) / 10,
            ratedProductCount: count,
          },
          triggeredBy,
        });
      })
      .catch((err) =>
        this.logger.error('Failed to update company rating', err),
      );
  }

  private async invalidateReviewsCache(productId: string): Promise<void> {
    const summaryKey = `reviews:summary:${productId}`;
    await this.redis.del(summaryKey);
    await this.redis.delPattern(`reviews:product:${productId}:*`);
  }

  private buildAdminManagerWhere(
    query: ReviewQueryDto,
    user: CurrentUser,
  ): Record<string, unknown> {
    const where: Record<string, unknown> = {};

    if (user.role === 'MANAGER') {
      where['product'] = {
        managerProfileId: user.managerProfileId,
        deletedAt: null,
      };
    }

    if (query.productId) where['productId'] = query.productId;
    if (query.userId && user.role === 'ADMIN') where['userId'] = query.userId;
    if (query.isVisible !== undefined) where['isVisible'] = query.isVisible;
    if (query.minRating || query.maxRating) {
      where['rating'] = {
        ...(query.minRating ? { gte: query.minRating } : {}),
        ...(query.maxRating ? { lte: query.maxRating } : {}),
      };
    }

    return where;
  }

  private buildOrderBy(query: ReviewQueryDto): Record<string, 'asc' | 'desc'> {
    const dir = query.sortOrder ?? 'desc';
    if (query.sortBy === 'likeCount') {
      return { createdAt: dir };
    }
    return { [query.sortBy ?? 'createdAt']: dir };
  }

  private mapToResponse(
    review: Review & { user?: { firstName: string; lastName: string } },
  ): ReviewResponseDto {
    return {
      id: review.id,
      userId: review.userId,
      productId: review.productId,
      rating: review.rating,
      isVerified: review.isVerified,
      isVisible: review.isVisible,
      title: review.title ?? '',
      comment: review.comment ?? '',
      likeCount: review.likeCount,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      userFirstName: review.user?.firstName,
      userLastName: review.user?.lastName,
    };
  }
}
