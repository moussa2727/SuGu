import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  ProductsRepository,
  ProductFilterParams,
  ProductWithRelations,
} from './repositories/products.repository';
import {
  ProductResponseDto,
  ProductListResponseDto,
  ManagerProductsSummaryDto,
  StockAlertResponseDto,
  ProductDetailResponseDto,
  ProductDashboardDto,
  CheckAvailabilityResultDto,
  ManagerDeactivationResultDto,
} from './dto/product-response.dto';
import { Prisma, ManagerProfile } from '@prisma/client';
import { RedisService } from '../cache/redis.service';

interface ManagerProfileWithUser extends ManagerProfile {
  user: {
    isActive: boolean;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly redisService: RedisService,
  ) {}

  // ==================== MÉTHODE PUBLIQUE AJOUTÉE ====================

  /**
   * Récupérer le profil manager associé à un userId.
   * Exposé publiquement pour éviter l'accès par bracket notation
   * depuis le contrôleur.
   */
  async getManagerProfileByUserId(
    userId: string,
  ): Promise<ManagerProfileWithUser | null> {
    return this.productsRepository.getManagerProfileByUserId(userId);
  }

  // ==================== MÉTHODES EXISTANTES (inchangées) ====================

  /**
   * Créer un nouveau produit avec cache et queue
   * - MANAGER : peut créer un produit pour son propre compte
   * - ADMIN : peut créer un produit pour n'importe quel manager
   */
  async create(
    createProductDto: CreateProductDto,
    userId: string,
    userRole: string,
  ): Promise<ProductResponseDto> {
    let managerProfileId: string;

    if (userRole === 'MANAGER') {
      const cacheKey = `manager:${userId}`;
      const cachedProfile =
        await this.redisService.get<ManagerProfileWithUser>(cacheKey);

      let managerProfile: ManagerProfileWithUser | null = cachedProfile;
      if (!cachedProfile) {
        managerProfile =
          await this.productsRepository.getManagerProfileByUserId(userId);
        if (managerProfile) {
          await this.redisService.set(cacheKey, managerProfile, 1200);
        }
      }

      if (!managerProfile) {
        throw new NotFoundException('Profil manager non trouvé');
      }
      if (!managerProfile.user.isActive) {
        throw new ForbiddenException(
          'Votre compte est désactivé. Vous ne pouvez pas créer de produits.',
        );
      }
      managerProfileId = managerProfile.id;
    } else if (userRole === 'ADMIN') {
      if (createProductDto.managerProfileId) {
        const managerProfile =
          await this.productsRepository.getManagerProfileByUserId(
            createProductDto.managerProfileId,
          );
        if (!managerProfile) {
          throw new NotFoundException('Profil manager non trouvé');
        }
        if (!managerProfile.user?.isActive) {
          throw new BadRequestException('Le manager spécifié est désactivé');
        }
        managerProfileId = managerProfile.id;
      } else {
        const adminProfile =
          await this.productsRepository.getManagerProfileByUserId(userId);
        if (adminProfile) {
          managerProfileId = adminProfile.id;
        } else {
          throw new BadRequestException(
            'Vous devez spécifier un manager pour ce produit',
          );
        }
      }
    } else {
      throw new ForbiddenException(
        "Vous n'avez pas les permissions pour créer un produit",
      );
    }

    if (createProductDto.slug) {
      const slugExists = await this.productsRepository.slugExists(
        createProductDto.slug,
      );
      if (slugExists) {
        throw new ConflictException('Ce slug est déjà utilisé');
      }
    }

    if (createProductDto.reference) {
      const refExists = await this.productsRepository.referenceExists(
        createProductDto.reference,
      );
      if (refExists) {
        throw new ConflictException('Cette référence est déjà utilisée');
      }
    }

    if (!createProductDto.photoUrl) {
      throw new BadRequestException('La photo du produit est obligatoire');
    }

    const product = await this.productsRepository.create({
      name: createProductDto.name,
      slug: createProductDto.slug || this.generateSlug(createProductDto.name),
      reference: createProductDto.reference || null,
      description: createProductDto.description || null,
      price: createProductDto.price,
      photoUrl: createProductDto.photoUrl,
      photoMetadata:
        (createProductDto.photoMetadata as Prisma.InputJsonValue) ?? null,
      discount: createProductDto.discount?.discount ?? null,
      discountPrice: createProductDto.discountPrice || null,
      discountStart: createProductDto.discount?.discountStart
        ? new Date(createProductDto.discount.discountStart)
        : null,
      discountEnd: createProductDto.discount?.discountEnd
        ? new Date(createProductDto.discount.discountEnd)
        : null,
      stockQuantity: createProductDto.stockQuantity ?? 0,
      lowStockThreshold: createProductDto.lowStockThreshold ?? 5,
      isOutOfStock: (createProductDto.stockQuantity ?? 0) === 0,
      isActive: true,
      createdBy: userId,
      managerProfile: { connect: { id: managerProfileId } },
      category: createProductDto.categoryId
        ? { connect: { id: createProductDto.categoryId } }
        : undefined,
    });

    return this.mapToProductResponse(product);
  }

  /**
   * Récupérer tous les produits (avec filtres)
   */
  async findAll(params: ProductFilterParams): Promise<ProductListResponseDto> {
    const result = await this.productsRepository.findAll(params);

    return {
      data: result.data.map((p) => this.mapToProductResponse(p)),
      meta: result.meta,
    };
  }

  /**
   * Récupérer un produit par ID avec cache
   */
  async findById(
    id: string,
    includeInactive: boolean = false,
  ): Promise<ProductResponseDto> {
    const cacheKey = `product:${id}:${includeInactive}`;
    const cachedProduct =
      await this.redisService.get<ProductResponseDto>(cacheKey);

    if (cachedProduct) {
      return cachedProduct;
    }

    const product = await this.productsRepository.findById(id, includeInactive);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (!includeInactive && !product.managerProfile?.user?.isActive) {
      throw new NotFoundException('Produit non disponible');
    }

    const response = this.mapToProductResponse(product);
    await this.redisService.set(cacheKey, response, 900);

    return response;
  }

  /**
   * Récupérer les détails complets d'un produit
   */
  async findDetailById(id: string): Promise<ProductDetailResponseDto> {
    const product = await this.productsRepository.findById(id, false);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (!product.managerProfile?.user?.isActive) {
      throw new NotFoundException('Produit non disponible');
    }

    return this.mapToProductDetailResponse(product);
  }

  /**
   * Mettre à jour un produit
   */
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
    userId: string,
    userRole: string,
  ): Promise<ProductResponseDto> {
    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (userRole === 'MANAGER') {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new ForbiddenException(
          'Vous ne pouvez modifier que vos propres produits',
        );
      }
      if (!managerProfile.user.isActive) {
        throw new ForbiddenException('Votre compte est désactivé');
      }
    }

    if (updateProductDto.slug && updateProductDto.slug !== product.slug) {
      const slugExists = await this.productsRepository.slugExists(
        updateProductDto.slug,
        id,
      );
      if (slugExists) {
        throw new ConflictException('Ce slug est déjà utilisé');
      }
    }

    if (
      updateProductDto.reference &&
      updateProductDto.reference !== product.reference
    ) {
      const refExists = await this.productsRepository.referenceExists(
        updateProductDto.reference,
        id,
      );
      if (refExists) {
        throw new ConflictException('Cette référence est déjà utilisée');
      }
    }

    const updateData: Prisma.ProductUpdateInput = {
      name: updateProductDto.name,
      slug: updateProductDto.slug,
      reference: updateProductDto.reference,
      description: updateProductDto.description,
      price: updateProductDto.price,
      photoUrl: updateProductDto.photoUrl,
      photoPublicId: updateProductDto.photoPublicId,
      discountPrice: updateProductDto.discountPrice,
      discountStart: updateProductDto.discountStart
        ? new Date(updateProductDto.discountStart)
        : undefined,
      discountEnd: updateProductDto.discountEnd
        ? new Date(updateProductDto.discountEnd)
        : undefined,
      stockQuantity: updateProductDto.stockQuantity,
      lowStockThreshold: updateProductDto.lowStockThreshold,
      isOutOfStock:
        updateProductDto.stockQuantity !== undefined
          ? updateProductDto.stockQuantity === 0
          : product.isOutOfStock,
      updatedBy: userId,
    };

    const updatedProduct = await this.productsRepository.update(id, updateData);
    return this.mapToProductResponse(updatedProduct);
  }

  /**
   * Supprimer un produit (soft delete)
   */
  async remove(id: string, userId: string, userRole: string): Promise<void> {
    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (userRole === 'MANAGER') {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new ForbiddenException(
          'Vous ne pouvez supprimer que vos propres produits',
        );
      }
    }

    await this.productsRepository.softDelete(id, userId);
  }

  /**
   * Suppression définitive d'un produit (admin uniquement)
   */
  async hardRemove(id: string, userRole: string): Promise<void> {
    if (userRole !== 'ADMIN') {
      throw new ForbiddenException(
        'Seul un admin peut supprimer définitivement un produit',
      );
    }

    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    await this.productsRepository.hardDelete(id);
  }

  /**
   * Activer/Désactiver un produit
   */
  async toggleStatus(
    id: string,
    isActive: boolean,
    userId: string,
    userRole: string,
  ): Promise<ProductResponseDto> {
    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (userRole === 'MANAGER') {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new ForbiddenException(
          'Vous ne pouvez modifier que vos propres produits',
        );
      }
    }

    const updatedProduct = await this.productsRepository.toggleStatus(
      id,
      isActive,
      userId,
    );

    // Invalider les caches produit (avec et sans détails)
    await this.redisService.delPattern(`product:${id}*`);
    console.log(`Product ${id} cache invalidated after status toggle`);

    return this.mapToProductResponse(updatedProduct);
  }

  /**
   * Récupérer les produits d'un manager spécifique
   */
  async findByManager(
    managerProfileId: string,
    userId: string,
    userRole: string,
    includeInactive: boolean = false,
  ): Promise<ProductResponseDto[]> {
    if (userRole === 'MANAGER') {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || managerProfile.id !== managerProfileId) {
        throw new ForbiddenException(
          'Vous ne pouvez voir que vos propres produits',
        );
      }
    }

    const products = await this.productsRepository.findByManagerId(
      managerProfileId,
      includeInactive,
    );

    return products.map((p) => this.mapToProductResponse(p));
  }

  /**
   * Obtenir les statistiques des produits d'un manager
   */
  async getManagerStats(
    managerProfileId: string,
    userId: string,
    userRole: string,
  ): Promise<ManagerProductsSummaryDto> {
    if (userRole === 'MANAGER') {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || managerProfile.id !== managerProfileId) {
        throw new ForbiddenException(
          'Vous ne pouvez voir que vos propres statistiques',
        );
      }
    }

    return this.productsRepository.getManagerStats(managerProfileId);
  }

  /**
   * Obtenir le dashboard d'un manager
   */
  async getManagerDashboard(
    managerProfileId: string,
    userId: string,
    userRole: string,
  ): Promise<ProductDashboardDto> {
    if (userRole === 'MANAGER') {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || managerProfile.id !== managerProfileId) {
        throw new ForbiddenException('Accès non autorisé');
      }
    }

    const [summary, lowStockProducts, topSelling, recentAlerts] =
      await Promise.all([
        this.productsRepository.getManagerStats(managerProfileId),
        this.productsRepository.getLowStockProducts(managerProfileId, 5),
        this.productsRepository.getTopSellingProducts(5),
        this.getLowStockAlerts(managerProfileId, 5),
      ]);

    return {
      summary,
      lowStock: lowStockProducts.map((p) => this.mapToProductResponse(p)),
      topSelling: topSelling.map((p) => this.mapToProductResponse(p)),
      recentAlerts,
    };
  }

  /**
   * Récupérer les alertes stock bas
   */
  async getLowStockAlerts(
    managerProfileId?: string,
    threshold: number = 5,
  ): Promise<StockAlertResponseDto[]> {
    const products = await this.productsRepository.getLowStockProducts(
      managerProfileId,
      threshold,
    );

    return products.map((p) => ({
      productId: p.id,
      productName: p.name,
      currentStock: p.stockQuantity,
      threshold: p.lowStockThreshold,
      managerEmail: p.managerProfile?.user?.email || '',
      alertDate: p.lastStockAlertAt || new Date(),
    }));
  }

  /**
   * Mettre à jour le stock d'un produit
   */
  async updateStock(
    id: string,
    quantity: number,
    userId: string,
    userRole: string,
    reason?: string,
  ): Promise<ProductResponseDto> {
    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (userRole === 'MANAGER') {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new ForbiddenException(
          'Vous ne pouvez modifier que vos propres produits',
        );
      }
    }

    const previousStock = product.stockQuantity;
    const updatedProduct = await this.productsRepository.updateStock(
      id,
      quantity,
      userId,
    );

    const movementType = quantity > previousStock ? 'RESTOCK' : 'REMOVE';
    await this.productsRepository.createStockMovement(
      id,
      movementType,
      Math.abs(quantity - previousStock),
      previousStock,
      quantity,
      reason || `Stock update by ${userRole}`,
      userId,
    );

    if (quantity <= updatedProduct.lowStockThreshold && quantity > 0) {
      await this.productsRepository.createStockAlert(
        id,
        quantity,
        updatedProduct.lowStockThreshold,
      );
    }

    return this.mapToProductResponse(updatedProduct);
  }

  /**
   * Désactiver tous les produits d'un manager (cascade)
   */
  async deactivateManagerProducts(
    managerUserId: string,
    adminId: string,
  ): Promise<ManagerDeactivationResultDto> {
    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(managerUserId);
    if (!managerProfile) {
      throw new NotFoundException('Profil manager non trouvé');
    }

    const deactivatedCount =
      await this.productsRepository.deactivateAllByManagerId(
        managerProfile.id,
        adminId,
      );

    return {
      managerId: managerUserId,
      deactivatedAt: new Date(),
      productsDeactivated: deactivatedCount,
      reason: 'Manager account deactivated',
    };
  }

  /**
   * Réactiver tous les produits d'un manager
   */
  async reactivateManagerProducts(
    managerUserId: string,
    adminId: string,
  ): Promise<{
    managerId: string;
    reactivatedAt: Date;
    reactivatedCount: number;
  }> {
    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(managerUserId);
    if (!managerProfile) {
      throw new NotFoundException('Profil manager non trouvé');
    }

    const reactivatedCount =
      await this.productsRepository.reactivateAllByManagerId(
        managerProfile.id,
        adminId,
      );

    return {
      managerId: managerUserId,
      reactivatedAt: new Date(),
      reactivatedCount,
    };
  }

  /**
   * Vérifier la disponibilité d'un produit
   */
  async checkAvailability(
    productId: string,
    quantity: number = 1,
  ): Promise<CheckAvailabilityResultDto> {
    const product = await this.productsRepository.findById(productId, false);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (!product.isActive) {
      return {
        productId,
        available: false,
        stock: 0,
        canFulfill: false,
        shortage: quantity,
        estimatedRestock: null,
      };
    }

    const availableStock = product.stockQuantity;
    const canFulfill = availableStock >= quantity;
    const shortage = canFulfill ? 0 : quantity - availableStock;

    return {
      productId,
      available: availableStock > 0,
      stock: availableStock,
      canFulfill,
      shortage,
      estimatedRestock: null,
    };
  }

  // ==================== MÉTHODES PRIVÉES ====================

  private generateSlug(name: string): string {
    return (
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Date.now()
    );
  }

  private mapToProductResponse(
    product: ProductWithRelations,
  ): ProductResponseDto {
    const managerFirstName = product.managerProfile?.user?.firstName ?? '';
    const managerLastName = product.managerProfile?.user?.lastName ?? '';
    const fullName = `${managerFirstName} ${managerLastName}`.trim();

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      reference: product.reference,
      description: product.description,
      price: product.price,
      // Promotion
      discount: product.discount,
      discountPrice: product.discountPrice,
      discountStart: product.discountStart,
      discountEnd: product.discountEnd,
      // Photo
      photoUrl: product.photoUrl,
      photoPublicId: product.photoPublicId,
      photoMetadata: product.photoMetadata as Record<string, unknown> | null,
      // Stock
      stockQuantity: product.stockQuantity,
      lowStockThreshold: product.lowStockThreshold,
      isOutOfStock: product.isOutOfStock,
      // Statistiques
      totalSold: product.totalSold,
      averageRating: product.averageRating,
      reviewCount: product.reviewCount,
      // Statut
      isActive: product.isActive,
      isDeleted: product.isDeleted,
      activatedAt: product.activatedAt,
      deactivatedAt: product.deactivatedAt,
      deletedAt: product.deletedAt,
      deactivatedBy: product.deactivatedBy,
      // Audit
      createdBy: product.createdBy,
      updatedBy: product.updatedBy,
      lastStockAlertAt: product.lastStockAlertAt,
      // Relations
      managerProfileId: product.managerProfileId,
      categoryId: product.categoryId,
      categoryName: product.category?.name,
      managerName: product.managerProfile?.companyName || fullName || 'Unknown',
      // Timestamps
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      // Calculated
      hasLowStock: product.stockQuantity <= product.lowStockThreshold,
    };
  }

  private mapToProductDetailResponse(
    product: ProductWithRelations,
  ): ProductDetailResponseDto {
    const baseResponse = this.mapToProductResponse(product);

    return {
      ...baseResponse,
      category: product.category
        ? {
            id: product.category.id,
            name: product.category.name,
          }
        : null,
      tags:
        product.tags?.map((t) => ({
          id: t.tag.id,
          name: t.tag.name,
        })) || [],
      images:
        product.images?.map((img) => ({
          id: img.id,
          url: img.url,
          altText: img.altText,
          isPrimary: img.isPrimary,
        })) || [],
      manager: {
        id: product.managerProfile?.id ?? '',
        companyName: product.managerProfile?.companyName ?? '',
        logoUrl:
          (product.managerProfile as { logoUrl?: string } | null)?.logoUrl ??
          null,
      },
      reviews: {
        average: product.averageRating,
        count: product.reviewCount,
        distribution: {},
      },
      relatedProducts: [],
    };
  }
}
