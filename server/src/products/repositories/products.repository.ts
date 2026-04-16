import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import {
  Prisma,
  Product,
  ProductImage,
  StockMovementType,
} from '@prisma/client';

// Type utilitaire pour les produits avec ou sans relations
export type ProductWithRelations = Product & {
  managerProfile?: {
    id: string;
    companyName: string | null;
    user: {
      email: string;
      firstName: string;
      lastName: string;
      isActive: boolean;
    };
  } | null;
  category?: { id: string; name: string } | null;
  images?: {
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
  }[];
  tags?: { tag: { id: string; name: string } }[];
  price: number;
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
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface ProductListResult {
  data: Product[];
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

  /**
   * Créer un nouveau produit
   */
  async create(data: Prisma.ProductCreateInput): Promise<Product> {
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
   */
  async findById(
    id: string,
    includeInactive: boolean = false,
  ): Promise<ProductWithRelations | null> {
    return this.prisma.product.findFirst({
      where: {
        id,
        ...(includeInactive ? {} : { isDeleted: false }),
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
        ...(includeInactive ? {} : { isDeleted: false }),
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
        ...(includeInactive ? {} : { isDeleted: false }),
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
          include: {
            tag: true,
          },
        },
      },
    });
  }

  /**
   * Liste des produits avec filtres
   * Uniquement produits actifs et managers actifs
   */
  async findAll(params: ProductFilterParams): Promise<ProductListResult> {
    const {
      page = 1,
      limit = 10,
      search,
      categoryId,
      managerId,
      isActive,
      lowStock,
      sortBy = 'createdAt',
      order = 'desc',
    } = params;

    const skip = (page - 1) * limit;

    // Construction du where
    const where: Prisma.ProductWhereInput = {
      isDeleted: false,
    };

    // Produit actif uniquement
    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    // Manager actif uniquement - IMPORTANT pour ne pas afficher les produits de managers désactivés
    where.managerProfile = {
      user: {
        isActive: true,
        isDeleted: false,
      },
    };

    // Recherche par nom
    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    // Filtre par catégorie
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Filtre par manager
    if (managerId) {
      where.managerProfileId = managerId;
    }

    // Alerte stock bas
    if (lowStock) {
      where.stockQuantity = {
        lte: this.prisma.product.fields.lowStockThreshold,
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: order,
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
            where: { isPrimary: true },
            take: 1,
          },
          tags: {
            include: {
              tag: true,
            },
          },
          _count: {
            select: {
              reviews: true,
              orderItems: true,
            },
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
   * Récupérer tous les produits d'un manager
   */
  async findByManagerId(
    managerProfileId: string,
    includeInactive: boolean = false,
  ): Promise<Product[]> {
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
          include: {
            tag: true,
          },
        },
        _count: {
          select: {
            reviews: true,
            orderItems: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Mettre à jour un produit
   */
  async update(id: string, data: Prisma.ProductUpdateInput): Promise<Product> {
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
   * Vérifier si un slug existe déjà
   */
  async slugExists(slug: string, excludeId?: string): Promise<boolean> {
    const where: Prisma.ProductWhereInput = {
      slug,
      isDeleted: false,
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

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
    const where: Prisma.ProductWhereInput = {
      reference,
      isDeleted: false,
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const count = await this.prisma.product.count({ where });
    return count > 0;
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
          stockQuantity: { lte: this.prisma.product.fields.lowStockThreshold },
        },
      }),
      this.prisma.product.count({
        where: {
          managerProfileId,
          isDeleted: false,
          isOutOfStock: true,
        },
      }),
      this.prisma.product.aggregate({
        where: {
          managerProfileId,
          isDeleted: false,
        },
        _sum: {
          price: true,
          stockQuantity: true,
        },
      }),
    ]);

    // Calculer la valeur totale du stock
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
   * Récupérer les produits avec stock bas pour un manager
   */
  async getLowStockProducts(managerProfileId?: string, threshold: number = 5) {
    const where: Prisma.ProductWhereInput = {
      isDeleted: false,
      isActive: true,
      stockQuantity: { lte: threshold },
      managerProfile: {
        user: { isActive: true },
      },
    };

    if (managerProfileId) {
      where.managerProfileId = managerProfileId;
    }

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
        category: {
          select: { id: true, name: true },
        },
      },
      orderBy: { stockQuantity: 'asc' },
    });
  }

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
      include: {
        managerProfile: true,
      },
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
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const newQuantity = Math.max(0, product.stockQuantity + adjustment);
    const isOutOfStock = newQuantity === 0;

    return this.prisma.product.update({
      where: { id },
      data: {
        stockQuantity: newQuantity,
        isOutOfStock,
        updatedBy,
      },
      include: {
        managerProfile: true,
      },
    });
  }

  /**
   * Incrémenter les ventes d'un produit
   */
  async incrementSales(id: string, quantity: number): Promise<void> {
    await this.prisma.product.update({
      where: { id },
      data: {
        totalSold: {
          increment: quantity,
        },
        stockQuantity: {
          decrement: quantity,
        },
      },
    });

    // Vérifier si le produit est maintenant en rupture de stock
    const product = await this.findById(id, true);
    if (product && product.stockQuantity === 0) {
      await this.prisma.product.update({
        where: { id },
        data: { isOutOfStock: true },
      });
    }
  }

  /**
   * Créer un mouvement de stock
   */
  async createStockMovement(
    productId: string,
    type: StockMovementType,
    quantity: number,
    oldStock: number,
    newStock: number,
    reason: string,
    createdBy: string,
  ) {
    return this.prisma.stockMovement.create({
      data: {
        productId,
        type,
        quantity,
        oldStock,
        newStock,
        reason,
        createdBy,
      },
    });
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
      include: {
        managerProfile: true,
      },
    });
  }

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
      this.prisma.product.count({
        where: { isDeleted: false },
      }),
      this.prisma.product.count({
        where: { isDeleted: false, isActive: true },
      }),
      this.prisma.product.count({
        where: { isDeleted: false, isActive: false },
      }),
      this.prisma.product.count({
        where: {
          isDeleted: false,
          isActive: true,
          stockQuantity: { lte: this.prisma.product.fields.lowStockThreshold },
        },
      }),
      this.prisma.product.count({
        where: {
          isDeleted: false,
          isOutOfStock: true,
        },
      }),
      this.prisma.product.aggregate({
        where: { isDeleted: false },
        _sum: {
          price: true,
          stockQuantity: true,
        },
      }),
    ]);

    // Calculer la valeur totale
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
          user: { isActive: true },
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
        category: {
          select: { id: true, name: true },
        },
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
          select: { products: true },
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

  /**
   * Recherche de produits (full-text)
   */
  async searchProducts(query: string, limit: number = 20): Promise<Product[]> {
    return this.prisma.product.findMany({
      where: {
        isDeleted: false,
        isActive: true,
        managerProfile: {
          user: { isActive: true },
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
        images: {
          where: { isPrimary: true },
          take: 1,
        },
      },
      orderBy: { totalSold: 'desc' },
    });
  }

  /**
   * Dupliquer un produit
   */
  async duplicate(
    productId: string,
    newName?: string,
    newSlug?: string,
  ): Promise<Product> {
    const original = await this.findById(productId, true);
    if (!original) {
      throw new NotFoundException('Produit original non trouvé');
    }

    // Extraire seulement les propriétés scalaires, exclure les relations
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
    } = original as ProductWithRelations & {
      managerProfileId?: string;
      categoryId?: string | null;
    };

    return this.prisma.product.create({
      data: {
        ...productData,
        name: newName || `${original.name} (Copy)`,
        slug: newSlug || `${original.slug}-copy-${Date.now()}`,
        reference: null,
        isActive: true,
        totalSold: 0,
        photoMetadata:
          (productData.photoMetadata as Prisma.InputJsonValue) ?? {},
        averageRating: 0,
        reviewCount: 0,
        createdBy: productData.updatedBy || productData.createdBy,
        stockQuantity: productData.stockQuantity ?? 0,
        isOutOfStock: productData.isOutOfStock ?? true,
        managerProfileId: managerProfileId ?? null,
        categoryId: categoryId ?? null,
      },
      include: {
        managerProfile: true,
        category: true,
        tags: true,
      },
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
      where: {
        id: { in: ids },
        isDeleted: false,
      },
      data: {
        ...data,
        updatedBy,
      },
    });

    return result.count;
  }

  /**
   * Bulk delete (soft)
   */
  async bulkSoftDelete(ids: string[], deletedBy: string): Promise<number> {
    const result = await this.prisma.product.updateMany({
      where: {
        id: { in: ids },
        isDeleted: false,
      },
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
   * Récupérer le profile manager par userId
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

  // ==================== PRODUCT IMAGE METHODS ====================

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

  async findProductImageById(id: string): Promise<ProductImage | null> {
    return this.prisma.productImage.findUnique({ where: { id } });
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

  async findFirstProductImage(
    where: Prisma.ProductImageWhereInput,
    orderBy?: Prisma.ProductImageOrderByWithRelationInput,
  ): Promise<ProductImage | null> {
    return this.prisma.productImage.findFirst({ where, orderBy });
  }
}
