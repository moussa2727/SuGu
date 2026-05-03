import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import {
  Prisma,
  Product,
  ProductImage,
  PriceHistory,
  StockMovementType,
} from '@prisma/client';

// Type utilitaire pour les produits avec ou sans relations
export type ProductWithRelations = Product & {
  managerProfile?: {
    id: string;
    companyName: string | null;
    companyIsActive: boolean;
    isVerified: boolean;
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

  // ==================== CRUD DE BASE ====================

  /**
   * Créer un nouveau produit
   */
  async create(data: Prisma.ProductCreateInput): Promise<ProductWithRelations> {
    return this.prisma.product.create({
      data,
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
        images: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
  }

  /**
   * Trouver un produit par ID
   *  Applique la règle de visibilité si includeInactive = false
   */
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
            user: {
              isActive: true,
              isDeleted: false,
            },
          },
        };
  }

  async findById(
    id: string,
    includeInactive: boolean = false,
  ): Promise<ProductWithRelations | null> {
    return this.prisma.product.findFirst({
      where: {
        id,
        ...this.buildVisibilityWhere(includeInactive),
      },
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
        images: {
          orderBy: { sortOrder: 'asc' },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        stockMovements: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
  }

  /**
   * Trouver un produit par slug
   */
  async findBySlug(
    slug: string,
    includeInactive: boolean = false,
  ): Promise<ProductWithRelations | null> {
    return this.prisma.product.findFirst({
      where: {
        slug,
        ...this.buildVisibilityWhere(includeInactive),
      },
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
        images: {
          orderBy: { sortOrder: 'asc' },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
  }

  /**
   * Trouver un produit par référence
   */
  async findByReference(
    reference: string,
    includeInactive: boolean = false,
  ): Promise<ProductWithRelations | null> {
    return this.prisma.product.findFirst({
      where: {
        reference,
        ...this.buildVisibilityWhere(includeInactive),
      },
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
        images: {
          orderBy: { sortOrder: 'asc' },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
  }

  /**
   * Liste des produits avec filtres
   *  Applique la règle de visibilité complète
   * - product.isActive === true
   * - product.isDeleted === false
   * - managerProfile.user.isActive === true
   * - managerProfile.companyIsActive === true
   */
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

    //  Construction du where avec règles de visibilité
    const where: Prisma.ProductWhereInput = {
      isDeleted: false,
      isActive: true,
      managerProfile: {
        isVerified: true,
        companyIsActive: true,
        user: {
          isActive: true,
          isDeleted: false,
        },
      },
    };

    // Filtre optionnel par manager (admin uniquement)
    if (managerId) {
      where.managerProfileId = managerId;
    }

    // Recherche par nom
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { reference: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Filtre par catégorie
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Filtre par statut actif (peut être forcé à false pour admin)
    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    // Alerte stock bas
    if (lowStock) {
      where.stockQuantity = { lte: 5 };
    }

    // Filtre par prix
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
          images: {
            where: { isPrimary: true },
            take: 1,
          },
          tags: {
            include: { tag: true },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Mettre à jour un produit
   */
  async update(
    id: string,
    data: Prisma.ProductUpdateInput,
  ): Promise<ProductWithRelations> {
    return this.prisma.product.update({
      where: { id },
      data,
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
        images: true,
        tags: {
          include: { tag: true },
        },
      },
    });
  }

  /**
   * Soft delete d'un produit
   */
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

  /**
   * Suppression définitive d'un produit
   */
  async hardDelete(id: string): Promise<Product> {
    return this.prisma.product.delete({
      where: { id },
    });
  }

  /**
   * Restaurer un produit soft-deleted
   *  Non autorisé pour les managers, uniquement pour admin si nécessaire
   */
  async restoreProduct(
    id: string,
    restoredBy: string,
    activateProduct: boolean = false,
  ): Promise<ProductWithRelations> {
    return this.prisma.product.update({
      where: { id },
      data: {
        isDeleted: false,
        deletedAt: null,
        isActive: activateProduct,
        activatedAt: activateProduct ? new Date() : undefined,
        updatedBy: restoredBy,
      },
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
        images: true,
        tags: {
          include: { tag: true },
        },
      },
    });
  }

  // ==================== GESTION DES STATUTS ====================

  /**
   * Changer le statut actif/inactif d'un produit
   */
  async toggleStatus(
    id: string,
    isActive: boolean,
    updatedBy: string,
  ): Promise<Product> {
    const updateData: Prisma.ProductUpdateInput = {
      isActive,
      updatedBy,
    };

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
      include: {
        managerProfile: true,
        category: true,
      },
    });
  }

  /**
   * Désactiver tous les produits d'un manager (cascade)
   */
  async deactivateAllByManagerId(
    managerProfileId: string,
    deactivatedBy: string,
  ): Promise<number> {
    const result = await this.prisma.product.updateMany({
      where: {
        managerProfileId,
        isDeleted: false,
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        deactivatedBy: deactivatedBy,
        updatedBy: deactivatedBy,
      },
    });
    return result.count;
  }

  /**
   * Réactiver tous les produits d'un manager
   */
  async reactivateAllByManagerId(
    managerProfileId: string,
    updatedBy: string,
  ): Promise<number> {
    const result = await this.prisma.product.updateMany({
      where: {
        managerProfileId,
        isDeleted: false,
        isActive: false,
      },
      data: {
        isActive: true,
        activatedAt: new Date(),
        deactivatedAt: null,
        deactivatedBy: null,
        updatedBy,
      },
    });
    return result.count;
  }

  /**
   * Créer un log de changement de statut
   */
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

  /**
   * Récupérer les logs de statut d'un produit
   */
  async getStatusLogs(productId: string) {
    return this.prisma.productStatusLog.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ==================== VALIDATION UNICITÉ ====================

  /**
   * Vérifier si un slug existe déjà
   */
  async slugExists(slug: string, excludeId?: string): Promise<boolean> {
    const where: Prisma.ProductWhereInput = { slug, isDeleted: false };
    if (excludeId) where.id = { not: excludeId };
    const count = await this.prisma.product.count({ where });
    return count > 0;
  }

  /**
   * Vérifier si une référence existe déjà
   */
  async referenceExists(
    reference: string,
    excludeId?: string,
  ): Promise<boolean> {
    const where: Prisma.ProductWhereInput = { reference, isDeleted: false };
    if (excludeId) where.id = { not: excludeId };
    const count = await this.prisma.product.count({ where });
    return count > 0;
  }

  // ==================== GESTION DES MANAGERS ====================

  /**
   * Récupérer le profil manager par userId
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
   * Récupérer un profil manager par ID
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

  /**
   * Récupérer les produits d'un manager spécifique
   */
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
        images: {
          where: { isPrimary: true },
          take: 1,
        },
        tags: {
          include: { tag: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Obtenir les statistiques des produits d'un manager
   */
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

    const totalValueHT = products.reduce(
      (sum, p) => sum + p.price * p.stockQuantity,
      0,
    );

    return {
      totalProducts,
      activeProducts,
      inactiveProducts,
      lowStockProducts,
      outOfStockProducts,
      totalValue: totalValueHT,
    };
  }

  /**
   * Rechercher les produits d'un manager avec filtres avancés
   */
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

  // ==================== GESTION DES IMAGES ====================

  /**
   * Créer une image produit
   */
  async createProductImage(
    data: Prisma.ProductImageCreateInput,
  ): Promise<ProductImage> {
    return this.prisma.productImage.create({ data });
  }

  /**
   * Récupérer toutes les images d'un produit
   */
  async findProductImages(productId: string): Promise<ProductImage[]> {
    return this.prisma.productImage.findMany({
      where: { productId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  /**
   * Compter le nombre d'images d'un produit
   */
  async countProductImages(productId: string): Promise<number> {
    return this.prisma.productImage.count({
      where: { productId },
    });
  }

  /**
   * Récupérer une image par ID
   */
  async findProductImageById(id: string): Promise<ProductImage | null> {
    return this.prisma.productImage.findUnique({ where: { id } });
  }

  /**
   * Récupérer la première image selon un critère
   */
  async findFirstProductImage(
    where: Prisma.ProductImageWhereInput,
    orderBy?: Prisma.ProductImageOrderByWithRelationInput,
  ): Promise<ProductImage | null> {
    return this.prisma.productImage.findFirst({ where, orderBy });
  }

  /**
   * Mettre à jour une image
   */
  async updateProductImage(
    id: string,
    data: Prisma.ProductImageUpdateInput,
  ): Promise<ProductImage> {
    return this.prisma.productImage.update({ where: { id }, data });
  }

  /**
   * Mettre à jour plusieurs images
   */
  async updateManyProductImages(
    where: Prisma.ProductImageWhereInput,
    data: Prisma.ProductImageUpdateInput,
  ): Promise<{ count: number }> {
    return this.prisma.productImage.updateMany({ where, data });
  }

  /**
   * Supprimer une image
   */
  async deleteProductImage(id: string): Promise<ProductImage> {
    return this.prisma.productImage.delete({ where: { id } });
  }

  /**
   * Supprimer toutes les images d'un produit
   */
  async deleteAllProductImages(productId: string): Promise<void> {
    await this.prisma.productImage.deleteMany({
      where: { productId },
    });
  }

  // ==================== GESTION DU STOCK ====================

  /**
   * Mettre à jour le stock d'un produit
   */
  async updateStock(
    id: string,
    quantity: number,
    updatedBy: string,
  ): Promise<Product> {
    const isOutOfStock = quantity === 0;
    return this.prisma.product.update({
      where: { id },
      data: {
        stockQuantity: quantity,
        isOutOfStock,
        updatedBy,
      },
      include: { managerProfile: true },
    });
  }

  /**
   * Ajuster le stock (ajout/retrait)
   */
  async adjustStock(
    id: string,
    adjustment: number,
    updatedBy: string,
  ): Promise<Product> {
    const product = await this.findById(id, true);
    if (!product) throw new NotFoundException('Produit non trouvé');

    const newQuantity = Math.max(0, product.stockQuantity + adjustment);
    const isOutOfStock = newQuantity === 0;

    return this.prisma.product.update({
      where: { id },
      data: {
        stockQuantity: newQuantity,
        isOutOfStock,
        updatedBy,
      },
      include: { managerProfile: true },
    });
  }

  /**
   * Incrémenter les ventes d'un produit
   */
  async incrementSales(id: string, quantity: number): Promise<void> {
    await this.prisma.product.update({
      where: { id },
      data: {
        totalSold: { increment: quantity },
        stockQuantity: { decrement: quantity },
      },
    });

    const product = await this.findById(id, true);
    if (product && product.stockQuantity === 0) {
      await this.prisma.product.update({
        where: { id },
        data: { isOutOfStock: true },
      });
    }
  }

  /**
   * Créer une alerte stock
   */
  async createStockAlert(
    productId: string,
    currentStock: number,
    threshold: number,
  ) {
    return this.prisma.stockAlert.create({
      data: {
        productId,
        currentStock,
        threshold,
        message: 'Stock faible',
      },
    });
  }

  /**
   * Récupérer les produits avec stock bas
   */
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

  /**
   * Créer un mouvement de stock
   */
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

  /**
   * Récupérer l'historique des mouvements de stock
   */
  async getStockMovements(productId: string) {
    return this.prisma.stockMovement.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ==================== GESTION DES PRIX ET HISTORIQUE ====================

  /**
   * Créer une entrée dans l'historique des prix
   */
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

  /**
   * Récupérer l'historique des prix d'un produit
   */
  async getPriceHistory(productId: string): Promise<PriceHistory[]> {
    return this.prisma.priceHistory.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ==================== GESTION DES VUES PRODUIT ====================

  /**
   * Enregistrer une vue de produit
   */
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

  /**
   * Compter le nombre de vues d'un produit
   */
  async countProductViews(productId: string): Promise<number> {
    return this.prisma.productView.count({
      where: { productId },
    });
  }

  // ==================== CATEGORY PATH (DÉNORMALISATION) ====================

  /**
   * Récupérer le chemin hiérarchique complet d'une catégorie
   */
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

  /**
   * Mettre à jour le categoryPath d'un produit
   */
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

  // ==================== STATISTIQUES & ANALYTICS ====================

  /**
   * Obtenir les statistiques globales des produits
   */
  async getGlobalStats() {
    const [
      totalProducts,
      activeProducts,
      inactiveProducts,
      lowStockCount,
      outOfStockCount,
    ] = await Promise.all([
      this.prisma.product.count({ where: { isDeleted: false } }),
      this.prisma.product.count({
        where: { isDeleted: false, isActive: true },
      }),
      this.prisma.product.count({
        where: { isDeleted: false, isActive: false },
      }),
      this.prisma.product.count({
        where: { isDeleted: false, isActive: true, stockQuantity: { lte: 5 } },
      }),
      this.prisma.product.count({
        where: { isDeleted: false, isOutOfStock: true },
      }),
    ]);

    const products = await this.prisma.product.findMany({
      where: { isDeleted: false },
      select: { price: true, stockQuantity: true },
    });

    const totalValueHT = products.reduce(
      (sum, p) => sum + p.price * p.stockQuantity,
      0,
    );

    return {
      totalProducts,
      activeProducts,
      inactiveProducts,
      lowStockCount,
      outOfStockCount,
      averagePriceHT: totalProducts > 0 ? totalValueHT / totalProducts : 0,
      totalStockValueHT: totalValueHT,
      totalStockValueTTC: totalValueHT * 1.2,
    };
  }

  /**
   * Top produits vendus
   */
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

  /**
   * Produits populaires (vues/ventes)
   */
  async findPopular(limit: number = 10): Promise<ProductWithRelations[]> {
    return this.prisma.product.findMany({
      where: {
        isActive: true,
        isDeleted: false,
        managerProfile: {
          isVerified: true,
          companyIsActive: true,
          user: { isActive: true },
        },
      },
      orderBy: [{ totalSold: 'desc' }, { reviewCount: 'desc' }],
      take: limit,
      include: {
        category: true,
        images: true,
        tags: { include: { tag: true } },
      },
    });
  }

  /**
   * Pagination cursor-based pour grandes listes
   */
  async findAllCursor(params: {
    cursor?: string;
    limit: number;
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
  }): Promise<ProductWithRelations[]> {
    const { cursor, limit, categoryId, minPrice, maxPrice } = params;

    const where: Prisma.ProductWhereInput = {
      isActive: true,
      isDeleted: false,
      managerProfile: {
        isVerified: true,
        companyIsActive: true,
        user: { isActive: true },
      },
    };

    if (categoryId) where.categoryId = categoryId;
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    return this.prisma.product.findMany({
      where,
      take: limit,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        images: true,
        tags: { include: { tag: true } },
      },
    });
  }

  /**
   * Distribution par catégorie
   */
  async getCategoryDistribution() {
    const categories = await this.prisma.category.findMany({
      include: {
        _count: {
          select: { products: { where: { isDeleted: false, isActive: true } } },
        },
      },
    });

    return categories.map((cat) => ({
      categoryId: cat.id,
      categoryName: cat.name,
      count: cat._count.products,
    }));
  }

  /**
   * Mettre à jour la note moyenne d'un produit
   */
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
      data: {
        averageRating: Math.round(averageRating * 10) / 10,
        reviewCount: reviews.length,
      },
    });
  }

  // ==================== RECHERCHE ====================

  /**
   * Recherche de produits (full-text)
   */
  async searchProducts(
    query: string,
    limit: number = 20,
  ): Promise<ProductWithRelations[]> {
    return this.prisma.product.findMany({
      where: {
        isDeleted: false,
        isActive: true,
        managerProfile: {
          user: { isActive: true },
          companyIsActive: true,
        },
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { reference: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      include: {
        category: true,
        images: { where: { isPrimary: true }, take: 1 },
      },
      orderBy: { totalSold: 'desc' },
    });
  }

  // ==================== OPÉRATIONS BULK ====================

  /**
   * Dupliquer un produit
   */
  async duplicate(
    productId: string,
    newName?: string,
    newSlug?: string,
  ): Promise<Product> {
    const original = await this.findById(productId, true);
    if (!original) throw new NotFoundException('Produit original non trouvé');

    /* eslint-disable @typescript-eslint/no-unused-vars */
    const {
      id,
      managerProfile,
      category,
      images,
      tags,
      stockMovements,
      reviews,
      createdAt,
      updatedAt,
      deletedAt,
      managerProfileId,
      categoryId,
      ...productData
    } = original;
    /* eslint-enable @typescript-eslint/no-unused-vars */

    return this.prisma.product.create({
      data: {
        ...productData,
        name: newName || `${original.name} (Copie)`,
        slug: newSlug || `${original.slug}-copy-${Date.now()}`,
        reference: null,
        isActive: true,
        totalSold: 0,
        averageRating: 0,
        reviewCount: 0,
        stockQuantity: productData.stockQuantity ?? 0,
        isOutOfStock: productData.isOutOfStock ?? true,
        managerProfileId: managerProfileId ?? null,
        categoryId: categoryId ?? null,
        createdBy: productData.updatedBy || productData.createdBy,
        photoMetadata: productData.photoMetadata ?? Prisma.JsonNull,
      },
      include: { managerProfile: true, category: true, tags: true },
    });
  }

  /**
   * Bulk update sur plusieurs produits
   */
  async bulkUpdate(
    ids: string[],
    data: Prisma.ProductUpdateInput,
    updatedBy: string,
  ): Promise<number> {
    const result = await this.prisma.product.updateMany({
      where: { id: { in: ids }, isDeleted: false },
      data: { ...data, updatedBy },
    });
    return result.count;
  }

  /**
   * Bulk soft delete
   */
  async bulkSoftDelete(ids: string[], deletedBy: string): Promise<number> {
    const result = await this.prisma.product.updateMany({
      where: { id: { in: ids }, isDeleted: false },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isActive: false,
        deactivatedBy: deletedBy,
        deactivatedAt: new Date(),
        updatedBy: deletedBy,
      },
    });
    return result.count;
  }

  /**
   * Transférer la propriété d'un produit à un autre manager
   */
  async transferOwnership(
    productId: string,
    newManagerProfileId: string,
    updatedBy: string,
  ): Promise<Product> {
    return this.prisma.product.update({
      where: { id: productId },
      data: {
        managerProfileId: newManagerProfileId,
        updatedBy,
      },
      include: { managerProfile: true },
    });
  }

  // ==================== PRODUITS SUPPRIMÉS ====================

  /**
   * Récupérer les produits supprimés (pour admin)
   */
  async findDeletedProducts(params: {
    page: number;
    limit: number;
  }): Promise<ProductListResult> {
    const { page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where: { isDeleted: true },
        skip,
        take: limit,
        orderBy: { deletedAt: 'desc' },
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
      this.prisma.product.count({ where: { isDeleted: true } }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ==================== EXPORT CSV ====================

  /**
   * Récupérer tous les produits pour export CSV
   */
  async findAllForExport(managerId?: string) {
    const where: Prisma.ProductWhereInput = { isDeleted: false };
    if (managerId) where.managerProfileId = managerId;

    return this.prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        reference: true,
        description: true,
        price: true,
        discountPrice: true,
        stockQuantity: true,
        isActive: true,
        categoryId: true,
        managerProfileId: true,
      },
    });
  }

  /**
   * Créer des produits en batch (import CSV)
   */
  async bulkCreateProducts(
    products: {
      name: string;
      slug: string;
      reference?: string;
      description?: string;
      price: number;
      stockQuantity: number;
      categoryId?: string;
      photoUrl: string;
    }[],
    createdBy: string,
    managerProfileId?: string,
  ) {
    const data = products.map((p) => ({
      ...p,
      createdBy,
      managerProfileId: managerProfileId ?? '',
      isActive: false,
    }));
    return this.prisma.product.createMany({ data, skipDuplicates: true });
  }
}
