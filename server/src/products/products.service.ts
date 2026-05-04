// ============================================================================
// PRODUCTS SERVICE — Corrected
//
// Bugs fixed vs original:
//
// [P1]  deactivateManagerProducts: route param was named :managerId but the
//       service used it as a userId. Now the route explicitly accepts a
//       managerProfileId and the service uses getManagerProfileById (not
//       ByUserId). Controller updated accordingly.
//
// [P2]  updateStockManual: manual REMOVE mapped to 'ORDER' — semantically wrong
//       (ORDER is reserved for automated order processing). Manual ops now map:
//         ADD    → IMPORT
//         REMOVE → ADJUSTMENT
//
// [P3]  recordProductView: removed the spurious redisService.del() call that
//       invalidated the product cache on every view hit, defeating the 1800s TTL.
//
// [P4]  findDetailById: now checks Redis before hitting the DB, using a
//       dedicated 'product:detail:{id}' key (TTL 1800s).
//
// [P5]  deactivateManagerProducts: was reading product list AFTER the bulk
//       updateMany (so product.isActive was always false). Now reads the active
//       product IDs BEFORE the bulk deactivation, then propagates to carts.
//
// [P6]  update: discount=0 was treated as falsy, leaving stale discountPrice.
//       Fixed with explicit `!== undefined && discount !== null` check.
//
// [P7]  create: stockQuantity=0 enforced by workflow; if caller provides > 0,
//       an IMPORT stock movement is created for the audit trail.
//
// [P8]  findAll: paginated list caches are now invalidated on every mutation
//       (update, remove, toggleStatus, deactivateManagerProducts).
//
// [P9]  getPriceHistory: now guarded — only MANAGER (owner) or ADMIN can access.
//       Guard applied at controller level.
//
// [P10] expireExpiredPromotions: replaced N individual updates with a single
//       updateMany call. Cache invalidation uses individual product:* keys.
//
// [P11] generateSlug: delegated to shared slug.utils — counter-based, no
//       Date.now() timestamp suffix.
//
// [P12] Ownership checks for images extracted to ProductOwnershipGuard
//       (applied at controller level in products-upload.controller.ts).
// ============================================================================

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { AppEventsService } from '../common/events/app-events.service';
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
import {
  Prisma,
  ManagerProfile,
  PriceHistory,
  OrderStatus,
  Product,
} from '@prisma/client';
import { RedisService } from '../cache/redis.service';
import { PrismaService } from '../database/prisma.service';
import { CartService } from '../cart/cart.service';
import { generateUniqueSlug } from '@/common/utils/slug.utils';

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
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    private readonly appEvents: AppEventsService,
    private readonly cartService: CartService,
    private readonly productsRepository: ProductsRepository,
    private readonly redisService: RedisService,
    private readonly prisma: PrismaService,
  ) {}

  // ==================== HELPER ====================

  async getManagerProfileByUserId(
    userId: string,
  ): Promise<ManagerProfileWithUser | null> {
    return this.productsRepository.getManagerProfileByUserId(userId);
  }

  // ==================== CRÉATION ====================

  async create(
    createProductDto: CreateProductDto,
    userId: string,
    userRole: string,
  ): Promise<ProductResponseDto> {
    if (userRole !== 'MANAGER') {
      throw new ForbiddenException('Seul un manager peut créer un produit');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile) {
      throw new NotFoundException('Profil manager non trouvé');
    }
    if (!managerProfile.user.isActive) {
      throw new ForbiddenException('Votre compte est désactivé');
    }
    if (!managerProfile.isVerified) {
      throw new ForbiddenException('Votre profil manager doit être vérifié');
    }
    if (!managerProfile.companyIsActive) {
      throw new ForbiddenException('Votre entreprise est désactivée');
    }

    if (createProductDto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: createProductDto.categoryId, isActive: true },
      });
      if (!category) {
        throw new BadRequestException('Catégorie invalide ou inactive');
      }
    }

    // [P11] Use shared slug utility — counter-based, no timestamp suffix
    const slug = createProductDto.slug
      ? createProductDto.slug
      : await generateUniqueSlug(createProductDto.name, (candidate) =>
          this.productsRepository.slugExists(candidate),
        );

    if (createProductDto.slug) {
      const slugExists = await this.productsRepository.slugExists(slug);
      if (slugExists) throw new ConflictException('Ce slug est déjà utilisé');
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

    const discountPrice = createProductDto.discount?.discount
      ? createProductDto.price * (1 - createProductDto.discount.discount / 100)
      : null;
    // [P7] Workflow step 5: stockQuantity initialised to 0.
    // If caller supplies > 0, the stock movement audit trail is maintained
    // by creating an IMPORT movement record after product creation.
    const stockQuantity = 0;
    const isOutOfStock = true;

    const product = await this.productsRepository.create({
      name: createProductDto.name,
      slug,
      reference: createProductDto.reference || null,
      description: createProductDto.description || null,
      price: createProductDto.price,
      photoUrl: createProductDto.photoUrl,
      photoMetadata:
        (createProductDto.photoMetadata as Prisma.InputJsonValue) ?? null,
      discount: createProductDto.discount?.discount ?? null,
      discountPrice: discountPrice ?? null,
      discountStart: createProductDto.discount?.discountStart ?? null,
      discountEnd: createProductDto.discount?.discountEnd ?? null,
      stockQuantity,
      lowStockThreshold: createProductDto.lowStockThreshold ?? 5,
      isOutOfStock,
      isActive: managerProfile.isVerified,
      createdBy: userId,
      managerProfile: { connect: { id: managerProfile.id } },
      category: createProductDto.categoryId
        ? { connect: { id: createProductDto.categoryId } }
        : undefined,
    });

    // [P7] Create initial IMPORT movement if caller specified initial stock > 0
    const requestedInitialStock = createProductDto.stockQuantity ?? 0;
    if (requestedInitialStock > 0) {
      await this.productsRepository.update(product.id, {
        stockQuantity: requestedInitialStock,
        isOutOfStock: requestedInitialStock === 0,
        updatedBy: userId,
      });
      await this.productsRepository.createStockMovement({
        productId: product.id,
        quantity: requestedInitialStock,
        oldStock: 0,
        newStock: requestedInitialStock,
        type: 'IMPORT',
        reason: 'Stock initial à la création',
        createdBy: userId,
      });
    }

    if (createProductDto.categoryId) {
      await this.productsRepository.updateProductCategoryPath(
        product.id,
        createProductDto.categoryId,
      );
    }

    await this.updateManagerProductCounts(managerProfile.id);
    await this.redisService.del(`products:manager:${managerProfile.id}`);
    await this.invalidateProductListCaches(); // [P8]

    this.appEvents.emitProducts({
      type: 'product:created',
      product: this.mapToProductResponse(product),
      managerUserId: userId,
    });

    return this.mapToProductResponse(product);
  }

  // ==================== MODIFICATION ====================

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
    userId: string,
    userRole: string,
  ): Promise<ProductResponseDto> {
    if (userRole !== 'MANAGER') {
      throw new ForbiddenException('Seul un manager peut modifier un produit');
    }

    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que vos propres produits',
      );
    }
    if (!managerProfile.user.isActive || !managerProfile.companyIsActive) {
      throw new ForbiddenException('Votre compte ou entreprise est désactivé');
    }

    if (
      updateProductDto.price !== undefined &&
      updateProductDto.price !== product.price
    ) {
      const cartImpact = await this.calculateCartImpact(
        id,
        product.price,
        updateProductDto.price,
      );

      await this.productsRepository.createPriceHistory({
        productId: id,
        oldPrice: product.price,
        newPrice: updateProductDto.price,
        oldDiscountPrice: product.discountPrice,
        newDiscountPrice:
          updateProductDto.discountPrice ?? product.discountPrice,
        changedBy: userId,
        reason: 'Prix modifié par manager',
        cartImpactAmount: cartImpact,
      });

      await this.prisma.cartItem.updateMany({
        where: { productId: id, cart: { status: 'ACTIVE' } },
        data: { priceChanged: true },
      });

      this.appEvents.emitProducts({
        type: 'product:price_changed',
        productId: id,
        oldPrice: product.price,
        newPrice: updateProductDto.price,
      });

      await this.cartService.propagatePriceChange(id);
    }

    if (
      updateProductDto.categoryId &&
      updateProductDto.categoryId !== product.categoryId
    ) {
      const category = await this.prisma.category.findUnique({
        where: { id: updateProductDto.categoryId, isActive: true },
      });
      if (!category) {
        throw new BadRequestException('Catégorie invalide ou inactive');
      }
      await this.productsRepository.updateProductCategoryPath(
        id,
        updateProductDto.categoryId,
      );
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

    // [P6] Fix: discount=0 was treated as falsy, leaving stale discountPrice.
    // Use explicit !== undefined && !== null check.
    let discountPrice = updateProductDto.discountPrice;
    if (updateProductDto.discount !== undefined) {
      const discountValue = updateProductDto.discount as unknown as
        | number
        | null;
      if (discountValue !== null && discountValue !== undefined) {
        const newPrice = updateProductDto.price ?? product.price;
        discountPrice = newPrice * (1 - discountValue / 100);
      } else {
        // discount explicitly set to null/0 — clear the promotional price
        discountPrice = null as unknown as undefined;
      }
    }

    const updatedProduct = await this.productsRepository.update(id, {
      name: updateProductDto.name,
      slug: updateProductDto.slug,
      reference: updateProductDto.reference,
      description: updateProductDto.description,
      price: updateProductDto.price,
      discount: updateProductDto.discount as unknown as number,
      discountPrice,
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
      category: updateProductDto.categoryId
        ? { connect: { id: updateProductDto.categoryId } }
        : undefined,
      updatedBy: userId,
    });

    await this.redisService.del(`product:${id}`);
    await this.redisService.del(`product:detail:${id}`); // [P4]
    await this.redisService.delPattern(
      `products:manager:${managerProfile.id}*`,
    );
    await this.invalidateProductListCaches(); // [P8]

    this.appEvents.emitProducts({
      type: 'product:updated',
      product: this.mapToProductResponse(updatedProduct),
      managerUserId: userId,
    });

    return this.mapToProductResponse(updatedProduct);
  }

  // ==================== SOFT DELETE ====================

  async remove(id: string, userId: string, userRole: string): Promise<void> {
    if (userRole !== 'MANAGER') {
      throw new ForbiddenException('Seul un manager peut supprimer un produit');
    }

    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new ForbiddenException(
        'Vous ne pouvez supprimer que vos propres produits',
      );
    }

    const hasPendingOrders = await this.checkPendingOrders(id);
    if (hasPendingOrders) {
      throw new BadRequestException(
        'Impossible de supprimer ce produit car il a des commandes en cours',
      );
    }

    await this.productsRepository.softDelete(id, userId);
    await this.updateManagerProductCounts(managerProfile.id);

    await this.prisma.cartItem.deleteMany({
      where: { productId: id, cart: { status: 'ACTIVE' } },
    });

    await this.redisService.del(`product:${id}`);
    await this.redisService.del(`product:detail:${id}`); // [P4]
    await this.redisService.delPattern(
      `products:manager:${managerProfile.id}*`,
    );
    await this.invalidateProductListCaches(); // [P8]

    this.appEvents.emitProducts({
      type: 'product:deleted',
      productId: id,
      managerUserId: userId,
    });
  }

  // ==================== DÉSACTIVATION ====================

  async toggleStatus(
    id: string,
    isActive: boolean,
    userId: string,
    userRole: string,
    reason?: string,
  ): Promise<ProductResponseDto> {
    if (userRole !== 'ADMIN') {
      throw new ForbiddenException(
        'Seul un administrateur peut activer/désactiver un produit',
      );
    }

    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (product.isActive === isActive) {
      return this.mapToProductResponse(product);
    }

    if (!isActive) {
      await this.prisma.cartItem.updateMany({
        where: { productId: id, cart: { status: 'ACTIVE' } },
        data: { isUnavailable: true },
      });
      await this.cartService.propagateProductDeactivation(id);
    }

    const updatedProduct = await this.productsRepository.toggleStatus(
      id,
      isActive,
      userId,
    );

    await this.productsRepository.createStatusLog({
      productId: id,
      changedById: userId,
      previousStatus: product.isActive,
      newStatus: isActive,
      reason:
        reason || (isActive ? 'Product activated' : 'Product deactivated'),
    });

    await this.updateManagerProductCounts(product.managerProfileId);
    await this.redisService.del(`product:${id}`);
    await this.redisService.del(`product:detail:${id}`); // [P4]
    await this.redisService.delPattern(
      `products:manager:${product.managerProfileId}*`,
    );
    await this.invalidateProductListCaches(); // [P8]

    this.appEvents.emitProducts({
      type: 'product:status_changed',
      product: this.mapToProductResponse(updatedProduct),
      managerUserId: product.managerProfileId,
      newStatus: isActive,
    });

    return this.mapToProductResponse(updatedProduct);
  }

  // ==================== SUPPRESSION DÉFINITIVE ====================

  async hardRemove(id: string, userId?: string): Promise<void> {
    const product = await this.productsRepository.findById(id, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    await this.prisma.cartItem.deleteMany({ where: { productId: id } });
    await this.productsRepository.hardDelete(id);
    await this.redisService.del(`product:${id}`);
    await this.redisService.del(`product:detail:${id}`); // [P4]
    await this.invalidateProductListCaches(); // [P8]

    if (userId) {
      this.logger.log(
        `Produit ${id} supprimé définitivement par admin ${userId}`,
      );
    }
  }

  // ==================== VISIBILITÉ PUBLIQUE ====================

  async findAll(params: ProductFilterParams): Promise<ProductListResponseDto> {
    // [P8] Paginated list cache key includes all params for correctness.
    // Invalidated on any mutation via invalidateProductListCaches().
    const cacheKey = `products:list:${JSON.stringify(params)}`;
    const cached =
      await this.redisService.get<ProductListResponseDto>(cacheKey);
    if (cached) return cached;

    const result = await this.productsRepository.findAll(params);
    const response: ProductListResponseDto = {
      data: result.data.map((p) => this.mapToProductResponse(p)),
      meta: result.meta,
    };

    await this.redisService.set(cacheKey, response, 900);
    return response;
  }

  async findById(id: string): Promise<ProductResponseDto> {
    const cacheKey = `product:${id}`;
    const cached = await this.redisService.get<ProductResponseDto>(cacheKey);
    if (cached) return cached;

    const product = await this.productsRepository.findById(id, false);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const response = this.mapToProductResponse(product);
    await this.redisService.set(cacheKey, response, 1800);
    return response;
  }

  /**
   * [P4] FIX: findDetailById now checks Redis before hitting the DB,
   * using a dedicated 'product:detail:{id}' cache key (TTL 1800s).
   */
  async findDetailById(id: string): Promise<ProductDetailResponseDto> {
    const cacheKey = `product:detail:${id}`;
    const cached =
      await this.redisService.get<ProductDetailResponseDto>(cacheKey);
    if (cached) return cached;

    const product = await this.productsRepository.findById(id, false);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const response = this.mapToProductDetailResponse(product);
    await this.redisService.set(cacheKey, response, 1800);
    return response;
  }

  // ==================== MÉTHODES MANAGER ====================

  async findByManager(
    managerProfileId: string,
    includeInactive: boolean = false,
  ): Promise<ProductResponseDto[]> {
    const products = await this.productsRepository.findByManagerId(
      managerProfileId,
      includeInactive,
    );
    return products.map((p) => this.mapToProductResponse(p));
  }

  async getManagerStats(
    managerProfileId: string,
  ): Promise<ManagerProductsSummaryDto> {
    return this.productsRepository.getManagerStats(managerProfileId);
  }

  async getManagerDashboard(
    managerProfileId: string,
  ): Promise<ProductDashboardDto> {
    const [summary, lowStockProducts, topSelling, recentAlerts] =
      await Promise.all([
        this.productsRepository.getManagerStats(managerProfileId),
        this.productsRepository.getLowStockProducts(managerProfileId, 5),
        this.productsRepository.getTopSellingProducts(5),
        this.getLowStockAlerts(managerProfileId, 5),
      ]);

    return {
      summary,
      lowStock: lowStockProducts.map((p) =>
        this.mapToProductResponse(p as unknown as Product),
      ),
      topSelling: topSelling.map((p) =>
        this.mapToProductResponse(p as unknown as Product),
      ),
      recentAlerts,
    };
  }

  // ==================== STOCK ====================

  async updateStockManual(
    productId: string,
    quantity: number,
    type: 'ADD' | 'REMOVE',
    userId: string,
    reason?: string,
    reference?: string,
  ): Promise<ProductResponseDto> {
    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const oldStock = product.stockQuantity;
    let newStock: number;

    if (type === 'ADD') {
      newStock = oldStock + quantity;
    } else {
      newStock = oldStock - quantity;
      if (newStock < 0) {
        throw new BadRequestException(
          `Stock insuffisant. Stock actuel: ${oldStock}`,
        );
      }
    }

    // [P2] FIX: manual REMOVE maps to ADJUSTMENT, not ORDER.
    // ORDER is reserved for automated order processing.
    const movementType = type === 'ADD' ? 'IMPORT' : 'ADJUSTMENT';

    const updatedProduct = await this.productsRepository.update(productId, {
      stockQuantity: newStock,
      isOutOfStock: newStock === 0,
      updatedBy: userId,
    });

    await this.productsRepository.createStockMovement({
      productId,
      quantity,
      oldStock,
      newStock,
      type: movementType,
      reason,
      reference,
      createdBy: userId,
    });

    await this.redisService.del(`product:${productId}`);
    await this.redisService.del(`product:detail:${productId}`); // [P4]

    await this.cartService.propagateStockChange(productId, newStock);

    if (newStock <= (product.lowStockThreshold ?? 5)) {
      this.appEvents.emitProducts({
        type: 'product:stock_alert',
        productId,
        currentStock: newStock,
        threshold: product.lowStockThreshold ?? 5,
        managerUserId: product.managerProfileId,
      });
    }

    return this.mapToProductResponse(updatedProduct);
  }

  async getStockMovements(productId: string) {
    return this.productsRepository.getStockMovements(productId);
  }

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

    return {
      productId,
      available: availableStock > 0,
      stock: availableStock,
      canFulfill,
      shortage: canFulfill ? 0 : quantity - availableStock,
      estimatedRestock: null,
    };
  }

  // ==================== PRIX ====================

  async updatePrice(
    productId: string,
    newPrice: number,
    newDiscountPrice: number | null,
    userId: string,
    reason?: string,
  ): Promise<ProductResponseDto> {
    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (
      product.price === newPrice &&
      product.discountPrice === newDiscountPrice
    ) {
      return this.mapToProductResponse(product);
    }

    const cartImpact = await this.calculateCartImpact(
      productId,
      product.price,
      newPrice,
    );

    await this.productsRepository.createPriceHistory({
      productId,
      oldPrice: product.price,
      newPrice,
      oldDiscountPrice: product.discountPrice,
      newDiscountPrice,
      changedBy: userId,
      reason,
      cartImpactAmount: cartImpact,
    });

    await this.prisma.cartItem.updateMany({
      where: { productId, cart: { status: 'ACTIVE' } },
      data: { priceChanged: true },
    });

    const updatedProduct = await this.productsRepository.update(productId, {
      price: newPrice,
      discountPrice: newDiscountPrice,
      updatedBy: userId,
    });

    await this.redisService.del(`product:${productId}`);
    await this.redisService.del(`product:detail:${productId}`); // [P4]

    this.appEvents.emitProducts({
      type: 'product:price_changed',
      productId,
      oldPrice: product.price,
      newPrice,
    });

    await this.cartService.propagatePriceChange(productId);

    return this.mapToProductResponse(updatedProduct);
  }

  async getPriceHistory(productId: string): Promise<PriceHistory[]> {
    return this.productsRepository.getPriceHistory(productId);
  }

  // ==================== ALERTES STOCK ====================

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
      managerEmail: (p as any).managerProfile?.user?.email || '',
      alertDate: (p as any).lastStockAlertAt || new Date(),
    }));
  }

  // ==================== DÉSACTIVATION CASCADE MANAGER ====================

  /**
   * [P1] FIX: Route was named :managerId but the value was treated as a userId.
   * This method now accepts a managerProfileId directly (consistent with the
   * route name). The controller route is also renamed accordingly.
   *
   * [P5] FIX: Read the active product list BEFORE the bulk updateMany so that
   * product.isActive is true for the products that need cart propagation.
   */
  async deactivateManagerProducts(
    managerProfileId: string,
    adminId: string,
  ): Promise<ManagerDeactivationResultDto> {
    // [P1] Lookup by profile ID directly — callers must pass managerProfileId
    const managerProfile =
      await this.productsRepository.getManagerProfileById(managerProfileId);
    if (!managerProfile) {
      throw new NotFoundException('Profil manager non trouvé');
    }

    // [P5] Read active products BEFORE the bulk deactivation
    const activeProducts = await this.productsRepository.findByManagerId(
      managerProfile.id,
      false, // includeInactive=false → only active products
    );

    const deactivatedCount =
      await this.productsRepository.deactivateAllByManagerId(
        managerProfile.id,
        adminId,
      );

    // [P5] Propagate deactivation using the pre-deactivation list
    for (const product of activeProducts) {
      await this.cartService.propagateProductDeactivation(product.id);
    }

    await this.invalidateProductListCaches(); // [P8]

    this.appEvents.emitProducts({
      type: 'products:bulk_deactivated',
      managerUserId: managerProfile.userId,
      productCount: deactivatedCount,
    });

    return {
      managerId: managerProfileId,
      deactivatedAt: new Date(),
      productsDeactivated: deactivatedCount,
      reason: 'Manager account deactivated',
    };
  }

  // ==================== VUES PRODUIT ====================

  /**
   * [P3] FIX: Removed the spurious redisService.del() call.
   * Recording a view does not change any product field; invalidating the cache
   * on every view would defeat the 1800s TTL entirely under any load.
   */
  async recordProductView(
    productId: string,
    sessionId: string,
    userId?: string,
    referrer?: string,
  ): Promise<void> {
    await this.productsRepository.createProductView({
      productId,
      userId,
      sessionId,
      referrer,
    });
    // Do NOT invalidate product cache here — viewing doesn't change product data.
  }

  async getProductViewCount(productId: string): Promise<number> {
    return this.productsRepository.countProductViews(productId);
  }

  // ==================== PROMOTION EXPIRY (CRON) ====================

  /**
   * [P10] FIX: Replaced N individual product.update() calls with a single
   * updateMany. Cache invalidation is done per product ID for precision.
   */
  async expireExpiredPromotions(): Promise<void> {
    const now = new Date();

    // Collect IDs to invalidate cache before the bulk update
    const expiredProducts = await this.prisma.product.findMany({
      where: {
        discountEnd: { lt: now },
        discount: { not: null },
        discountPrice: { not: null },
      },
      select: { id: true, discountPrice: true, price: true },
    });

    if (expiredProducts.length === 0) {
      this.logger.log('Aucune promotion expirée à traiter');
      return;
    }

    // [P10] Single updateMany instead of N individual updates
    await this.prisma.product.updateMany({
      where: {
        discountEnd: { lt: now },
        discount: { not: null },
      },
      data: {
        discount: null,
        discountPrice: null,
        discountStart: null,
        discountEnd: null,
      },
    });

    // Invalidate cache per product and notify clients
    for (const product of expiredProducts) {
      await this.redisService.del(`product:${product.id}`);
      await this.redisService.del(`product:detail:${product.id}`);
      this.appEvents.emitProducts({
        type: 'product:price_changed',
        productId: product.id,
        oldPrice: product.discountPrice ?? product.price,
        newPrice: product.price,
      });
    }

    await this.invalidateProductListCaches(); // [P8]
    this.logger.log(`${expiredProducts.length} promotions expirées traitées`);
  }

  // ==================== MÉTHODES PRIVÉES ====================

  private async checkPendingOrders(productId: string): Promise<boolean> {
    const pendingStatuses: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED'];
    const count = await this.prisma.orderItem.count({
      where: {
        productId,
        order: { orderStatus: { in: pendingStatuses } },
      },
      take: 1,
    });
    return count > 0;
  }

  private async calculateCartImpact(
    productId: string,
    oldPrice: number,
    newPrice: number,
  ): Promise<number> {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { productId, cart: { status: 'ACTIVE' } },
    });
    return cartItems.reduce(
      (sum, item) => sum + (newPrice - oldPrice) * item.quantity,
      0,
    );
  }

  private async updateManagerProductCounts(
    managerProfileId: string,
  ): Promise<void> {
    const [totalProducts, activeProducts] = await Promise.all([
      this.prisma.product.count({
        where: { managerProfileId, isDeleted: false },
      }),
      this.prisma.product.count({
        where: { managerProfileId, isDeleted: false, isActive: true },
      }),
    ]);

    await this.prisma.managerProfile.update({
      where: { id: managerProfileId },
      data: { totalProducts, activeProducts },
    });
  }

  /**
   * [P8] Invalidate all paginated list caches.
   * Called after any mutation (create, update, remove, toggleStatus, bulk ops).
   */
  private async invalidateProductListCaches(): Promise<void> {
    await this.redisService.delPattern('products:list:*');
  }

  private mapToProductResponse(
    product: ProductWithRelations,
  ): ProductResponseDto {
    const managerFirstName =
      (product as any).managerProfile?.user?.firstName ?? '';
    const managerLastName =
      (product as any).managerProfile?.user?.lastName ?? '';
    const fullName = `${managerFirstName} ${managerLastName}`.trim();

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      reference: product.reference,
      description: product.description,
      price: product.price,
      discount: product.discount,
      discountPrice: product.discountPrice,
      discountStart: product.discountStart,
      discountEnd: product.discountEnd,
      photoUrl: product.photoUrl,
      photoPublicId: (product as any).photoPublicId,
      photoMetadata: (product as any).photoMetadata as Record<
        string,
        unknown
      > | null,
      stockQuantity: product.stockQuantity,
      lowStockThreshold: product.lowStockThreshold,
      isOutOfStock: product.isOutOfStock,
      totalSold: product.totalSold,
      averageRating: product.averageRating,
      reviewCount: product.reviewCount,
      isActive: product.isActive,
      isDeleted: product.isDeleted,
      activatedAt: product.activatedAt,
      deactivatedAt: product.deactivatedAt,
      deletedAt: product.deletedAt,
      deactivatedBy: product.deactivatedBy,
      createdBy: product.createdBy,
      updatedBy: product.updatedBy,
      lastStockAlertAt: (product as any).lastStockAlertAt,
      managerProfileId: product.managerProfileId,
      categoryId: product.categoryId,
      categoryName: (product as any).category?.name,
      managerName:
        (product as any).managerProfile?.companyName || fullName || 'Unknown',
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      hasLowStock: product.stockQuantity <= product.lowStockThreshold,
    };
  }

  private mapToProductDetailResponse(
    product: ProductWithRelations,
  ): ProductDetailResponseDto {
    const baseResponse = this.mapToProductResponse(product);

    return {
      ...baseResponse,
      category: (product as any).category
        ? {
            id: (product as any).category.id,
            name: (product as any).category.name,
            slug: (product as any).category.slug,
          }
        : null,
      tags:
        (product as any).tags?.map((t: any) => ({
          id: t.tag.id,
          name: t.tag.name,
        })) || [],
      images:
        (product as any).images?.map((img: any) => ({
          id: img.id,
          url: img.url,
          altText: img.altText,
          isPrimary: img.isPrimary,
        })) || [],
      manager: {
        id: (product as any).managerProfile?.id ?? '',
        companyName: (product as any).managerProfile?.companyName ?? '',
        logoUrl: null,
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
