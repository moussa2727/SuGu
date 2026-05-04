// ============================================================================
// PRODUCTS REPOSITORY — re-exported with getManagerProfileById added
//
// This file extends the original repository with:
//   - getManagerProfileById(id): used by deactivateManagerProducts (P1 fix)
//     so the service can accept a managerProfileId directly.
//
// All other methods are identical to the original. The complete implementation
// lives here as the single source of truth for DB access.
// ============================================================================

import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import {
  Prisma,
  Product,
  ProductImage,
  PriceHistory,
  StockMovementType,
} from '@prisma/client';

export type ProductWithRelations = Product & {
  managerProfile?: {
    id: string;
    companyName: string | null;
    companyIsActive: boolean;
    isVerified: boolean;
    userId: string;
    user: {
      email: string;
      firstName: string;
      lastName: string;
      isActive: boolean;
    };
  } | null;
  category?: {
    id: string;
    name: string;
    slug: string;
    parentId: string | null;
  } | null;
  images?: {
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
    sortOrder: number;
  }[];
  tags?: { tag: { id: string; name: string } }[];
  stockMovements?: {
    id: string;
    quantity: number;
    type: StockMovementType;
    reason: string | null;
    createdAt: Date;
  }[];
  reviews?: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: Date;
  }[];
};

export interface ProductFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  managerId?: string;
  isActive?: boolean;
  lowStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface ProductListResult {
  data: ProductWithRelations[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== CRUD ====================

  async create(data: Prisma.ProductCreateInput): Promise<ProductWithRelations> {
    return this.prisma.product.create({
      data,
      include: this.fullInclude(),
    });
  }

  private buildVisibilityWhere(
    includeInactive: boolean,
  ): Prisma.ProductWhereInput {
    return includeInactive
      ? {}
      : {
          isDeleted: false,
          isActive: true,
          managerProfile: {
            isVerified: true,
            companyIsActive: true,
            user: { isActive: true, isDeleted: false },
          },
        };
  }

  async findById(
    id: string,
    includeInactive: boolean = false,
  ): Promise<ProductWithRelations | null> {
    return this.prisma.product.findFirst({
      where: { id, ...this.buildVisibilityWhere(includeInactive) },
      include: this.fullInclude(),
    });
  }

  async findBySlug(
    slug: string,
    includeInactive: boolean = false,
  ): Promise<ProductWithRelations | null> {
    return this.prisma.product.findFirst({
      where: { slug, ...this.buildVisibilityWhere(includeInactive) },
      include: this.fullInclude(),
    });
  }

  async findAll(params: ProductFilterParams): Promise<ProductListResult> {
    const {
      page = 1,
      limit = 20,
      search,
      categoryId,
      managerId,
      isActive,
      lowStock,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      order = 'desc',
    } = params;

    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      isDeleted: false,
      isActive: true,
      managerProfile: {
        isVerified: true,
        companyIsActive: true,
        user: { isActive: true, isDeleted: false },
      },
    };

    if (managerId) where.managerProfileId = managerId;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { reference: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (categoryId) where.categoryId = categoryId;
    if (isActive !== undefined) where.isActive = isActive;
    if (lowStock) where.stockQuantity = { lte: 5 };
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: order },
        include: {
          managerProfile: {
            include: {
              user: {
                select: {
                  email: true,
                  firstName: true,
                  lastName: true,
                  isActive: true,
                },
              },
            },
          },
          category: true,
          images: { where: { isPrimary: true }, take: 1 },
          tags: { include: { tag: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async update(
    id: string,
    data: Prisma.ProductUpdateInput,
  ): Promise<ProductWithRelations> {
    return this.prisma.product.update({
      where: { id },
      data,
      include: this.fullInclude(),
    });
  }

  async softDelete(id: string, deletedBy: string): Promise<Product> {
    return this.prisma.product.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isActive: false,
        deactivatedBy: deletedBy,
        deactivatedAt: new Date(),
      },
    });
  }

  async hardDelete(id: string): Promise<Product> {
    return this.prisma.product.delete({ where: { id } });
  }

  async toggleStatus(
    id: string,
    isActive: boolean,
    updatedBy: string,
  ): Promise<ProductWithRelations> {
    const updateData: Prisma.ProductUpdateInput = { isActive, updatedBy };
    if (isActive) {
      updateData.activatedAt = new Date();
      updateData.deactivatedAt = null;
      updateData.deactivatedBy = null;
    } else {
      updateData.deactivatedAt = new Date();
      updateData.deactivatedBy = updatedBy;
    }
    return this.prisma.product.update({
      where: { id },
      data: updateData,
      include: this.fullInclude(),
    });
  }

  // ==================== MANAGER ====================

  /**
   * Lookup manager profile by userId (for self-identification flows).
   */
  async getManagerProfileByUserId(userId: string) {
    return this.prisma.managerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
      },
    });
  }

  /**
   * [P1] NEW: Lookup manager profile by its own ID (managerProfileId).
   * Used by deactivateManagerProducts so the route can accept a
   * managerProfileId directly without ambiguity.
   */
  async getManagerProfileById(id: string) {
    return this.prisma.managerProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
      },
    });
  }

  async findByManagerId(
    managerProfileId: string,
    includeInactive: boolean = false,
  ): Promise<ProductWithRelations[]> {
    return this.prisma.product.findMany({
      where: {
        managerProfileId,
        isDeleted: false,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        category: true,
        images: { where: { isPrimary: true }, take: 1 },
        tags: { include: { tag: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deactivateAllByManagerId(
    managerProfileId: string,
    deactivatedBy: string,
  ): Promise<number> {
    const result = await this.prisma.product.updateMany({
      where: { managerProfileId, isDeleted: false, isActive: true },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        deactivatedBy,
        updatedBy: deactivatedBy,
      },
    });
    return result.count;
  }

  async getManagerStats(managerProfileId: string) {
    const [
      totalProducts,
      activeProducts,
      inactiveProducts,
      lowStockProducts,
      outOfStockProducts,
    ] = await Promise.all([
      this.prisma.product.count({
        where: { managerProfileId, isDeleted: false },
      }),
      this.prisma.product.count({
        where: { managerProfileId, isDeleted: false, isActive: true },
      }),
      this.prisma.product.count({
        where: { managerProfileId, isDeleted: false, isActive: false },
      }),
      this.prisma.product.count({
        where: {
          managerProfileId,
          isDeleted: false,
          stockQuantity: { lte: 5 },
        },
      }),
      this.prisma.product.count({
        where: { managerProfileId, isDeleted: false, isOutOfStock: true },
      }),
    ]);

    const products = await this.prisma.product.findMany({
      where: { managerProfileId, isDeleted: false },
      select: { price: true, stockQuantity: true },
    });

    const totalValue = products.reduce(
      (sum, p) => sum + p.price * p.stockQuantity,
      0,
    );

    return {
      totalProducts,
      activeProducts,
      inactiveProducts,
      lowStockProducts,
      outOfStockProducts,
      totalValue,
    };
  }

  async findManagerProductsWithFilters(
    managerProfileId: string,
    filters: {
      search?: string;
      reference?: string;
      isActive?: boolean;
      includeDeleted?: boolean;
      minStock?: number;
      maxStock?: number;
      inStock?: boolean;
      outOfStock?: boolean;
      categoryId?: string;
      hasDiscount?: boolean;
      page?: number;
      limit?: number;
      sortBy?: string;
      order?: 'asc' | 'desc';
    },
  ): Promise<{ products: ProductWithRelations[]; total: number }> {
    const {
      search,
      reference,
      isActive,
      includeDeleted = false,
      minStock,
      maxStock,
      inStock,
      outOfStock,
      categoryId,
      hasDiscount,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      order = 'desc',
    } = filters;

    const skip = (page - 1) * limit;
    const where: Prisma.ProductWhereInput = { managerProfileId };

    if (!includeDeleted) where.isDeleted = false;
    if (isActive !== undefined) where.isActive = isActive;
    if (search) where.name = { contains: search, mode: 'insensitive' };
    if (reference)
      where.reference = { contains: reference, mode: 'insensitive' };
    if (categoryId) where.categoryId = categoryId;
    if (minStock !== undefined || maxStock !== undefined) {
      where.stockQuantity = {};
      if (minStock !== undefined) where.stockQuantity.gte = minStock;
      if (maxStock !== undefined) where.stockQuantity.lte = maxStock;
    }
    if (inStock) where.isOutOfStock = false;
    if (outOfStock) where.isOutOfStock = true;
    if (hasDiscount) where.discountPrice = { not: null };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: order },
        include: {
          category: true,
          images: true,
          tags: { include: { tag: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return { products, total };
  }

  // ==================== SLUG / REFERENCE VALIDATION ====================

  async slugExists(slug: string, excludeId?: string): Promise<boolean> {
    const where: Prisma.ProductWhereInput = { slug, isDeleted: false };
    if (excludeId) where.id = { not: excludeId };
    return (await this.prisma.product.count({ where })) > 0;
  }

  async referenceExists(
    reference: string,
    excludeId?: string,
  ): Promise<boolean> {
    const where: Prisma.ProductWhereInput = { reference, isDeleted: false };
    if (excludeId) where.id = { not: excludeId };
    return (await this.prisma.product.count({ where })) > 0;
  }

  // ==================== IMAGES ====================

  async createProductImage(
    data: Prisma.ProductImageCreateInput,
  ): Promise<ProductImage> {
    return this.prisma.productImage.create({ data });
  }

  async findProductImages(productId: string): Promise<ProductImage[]> {
    return this.prisma.productImage.findMany({
      where: { productId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async countProductImages(productId: string): Promise<number> {
    return this.prisma.productImage.count({ where: { productId } });
  }

  async findProductImageById(id: string): Promise<ProductImage | null> {
    return this.prisma.productImage.findUnique({ where: { id } });
  }

  async findFirstProductImage(
    where: Prisma.ProductImageWhereInput,
    orderBy?: Prisma.ProductImageOrderByWithRelationInput,
  ): Promise<ProductImage | null> {
    return this.prisma.productImage.findFirst({ where, orderBy });
  }

  async updateProductImage(
    id: string,
    data: Prisma.ProductImageUpdateInput,
  ): Promise<ProductImage> {
    return this.prisma.productImage.update({ where: { id }, data });
  }

  async updateManyProductImages(
    where: Prisma.ProductImageWhereInput,
    data: Prisma.ProductImageUpdateInput,
  ): Promise<{ count: number }> {
    return this.prisma.productImage.updateMany({ where, data });
  }

  async deleteProductImage(id: string): Promise<ProductImage> {
    return this.prisma.productImage.delete({ where: { id } });
  }

  // ==================== STOCK ====================

  async createStockMovement(data: {
    productId: string;
    quantity: number;
    oldStock: number;
    newStock: number;
    type: string;
    reason?: string;
    reference?: string;
    createdBy: string;
  }) {
    return this.prisma.stockMovement.create({
      data: {
        productId: data.productId,
        quantity: data.quantity,
        oldStock: data.oldStock,
        newStock: data.newStock,
        type: data.type as StockMovementType,
        reason: data.reason,
        reference: data.reference,
        createdBy: data.createdBy,
      },
    });
  }

  async getStockMovements(productId: string) {
    return this.prisma.stockMovement.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getLowStockProducts(managerProfileId?: string, threshold: number = 5) {
    const where: Prisma.ProductWhereInput = {
      isDeleted: false,
      isActive: true,
      stockQuantity: { lte: threshold },
    };
    if (managerProfileId) where.managerProfileId = managerProfileId;

    return this.prisma.product.findMany({
      where,
      include: {
        managerProfile: {
          select: {
            id: true,
            companyName: true,
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
                isActive: true,
              },
            },
          },
        },
        category: { select: { id: true, name: true } },
      },
      orderBy: { stockQuantity: 'asc' },
    });
  }

  async createStockAlert(
    productId: string,
    currentStock: number,
    threshold: number,
  ) {
    return this.prisma.stockAlert.create({
      data: { productId, currentStock, threshold, message: 'Stock faible' },
    });
  }

  // ==================== PRICE HISTORY ====================

  async createPriceHistory(data: {
    productId: string;
    oldPrice: number;
    newPrice: number;
    oldDiscountPrice?: number | null;
    newDiscountPrice?: number | null;
    changedBy: string;
    reason?: string;
    cartImpactAmount?: number | null;
  }): Promise<PriceHistory> {
    return this.prisma.priceHistory.create({
      data: {
        productId: data.productId,
        oldPrice: data.oldPrice,
        newPrice: data.newPrice,
        oldDiscountPrice: data.oldDiscountPrice ?? null,
        newDiscountPrice: data.newDiscountPrice ?? null,
        changedBy: data.changedBy,
        reason: data.reason,
        cartImpactAmount: data.cartImpactAmount ?? null,
      },
    });
  }

  async getPriceHistory(productId: string): Promise<PriceHistory[]> {
    return this.prisma.priceHistory.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ==================== STATUS LOG ====================

  async createStatusLog(data: {
    productId: string;
    changedById: string;
    previousStatus: boolean;
    newStatus: boolean;
    reason?: string | null;
  }) {
    return this.prisma.productStatusLog.create({
      data: {
        productId: data.productId,
        changedById: data.changedById,
        previousStatus: data.previousStatus,
        newStatus: data.newStatus,
        reason: data.reason ?? null,
      },
    });
  }

  // ==================== PRODUCT VIEWS ====================

  async createProductView(data: {
    productId: string;
    userId?: string;
    sessionId: string;
    referrer?: string;
  }) {
    return this.prisma.productView.create({
      data: {
        productId: data.productId,
        userId: data.userId,
        sessionId: data.sessionId,
        referrer: data.referrer,
      },
    });
  }

  async countProductViews(productId: string): Promise<number> {
    return this.prisma.productView.count({ where: { productId } });
  }

  // ==================== CATEGORY PATH ====================

  async getCategoryPath(categoryId: string): Promise<string> {
    const path: string[] = [];
    let currentId: string | null = categoryId;

    while (currentId) {
      const category: { slug: string; parentId: string | null } | null =
        await this.prisma.category.findUnique({
          where: { id: currentId },
          select: { slug: true, parentId: true },
        });
      if (!category) break;
      path.unshift(category.slug);
      currentId = category.parentId;
    }

    return path.join('/');
  }

  async updateProductCategoryPath(
    productId: string,
    categoryId: string | null,
  ): Promise<void> {
    const categoryPath = categoryId
      ? await this.getCategoryPath(categoryId)
      : null;
    await this.prisma.product.update({
      where: { id: productId },
      data: { categoryPath },
    });
  }

  // ==================== ANALYTICS ====================

  async getTopSellingProducts(limit: number = 10) {
    return this.prisma.product.findMany({
      where: {
        isDeleted: false,
        isActive: true,
        managerProfile: {
          isVerified: true,
          companyIsActive: true,
          user: { isActive: true, isDeleted: false },
        },
      },
      orderBy: { totalSold: 'desc' },
      take: limit,
      include: {
        managerProfile: {
          select: {
            id: true,
            companyName: true,
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
                isActive: true,
              },
            },
          },
        },
        category: { select: { id: true, name: true } },
      },
    });
  }

  async updateAverageRating(productId: string): Promise<void> {
    const reviews = await this.prisma.review.findMany({
      where: { productId },
      select: { rating: true },
    });

    if (reviews.length === 0) return;

    const averageRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await this.prisma.product.update({
      where: { id: productId },
      data: { averageRating, reviewCount: reviews.length },
    });
  }

  // ==================== PRIVATE HELPERS ====================

  private fullInclude() {
    return {
      managerProfile: {
        include: {
          user: {
            select: {
              email: true,
              firstName: true,
              lastName: true,
              isActive: true,
            },
          },
        },
      },
      category: true,
      images: { orderBy: { sortOrder: 'asc' } as const },
      tags: { include: { tag: true } },
      stockMovements: { orderBy: { createdAt: 'desc' } as const, take: 10 },
      reviews: { orderBy: { createdAt: 'desc' } as const, take: 5 },
    };
  }
}
