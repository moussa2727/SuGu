// cart.service.ts
// ============================================================================
// CART SERVICE - Logique métier complète du panier
// ============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/cache/redis.service';
import { QueueService } from '@/queue/queue.service';
import { MailService } from '@/mail/mail.service';
import {
  AddToCartDto,
  UpdateCartItemDto,
  CartResponseDto,
  CartItemResponseDto,
} from './dto';
import { CartGateway } from './cart.gateway';
import {
  OrderStatus,
  PaymentStatus,
  StockMovementType,
  CartStatus,
  Prisma,
} from '@prisma/client';

// ============================================================================
// CART SERVICE
//
// Workflow respecté :
//
// Règle de visibilité complète appliquée partout :
//   product.isActive === true
//   product.isDeleted === false
//   product.managerProfile.isActive === true
//   product.managerProfile.companyIsActive === true
//
// Flags CartItem (priceChanged, isUnavailable, stockChanged) :
//   - lus depuis la base dans toCartResponseDto — jamais figés à false
//   - mis à jour par la propagation depuis ProductsService
//
// WebSocket :
//   - Émis uniquement après mutation — jamais sur GET
//   - Cible : user:{userId} uniquement — jamais admins
//
// Crons :
//   - 02h00 : ACTIVE → ABANDONED si lastActivity > 24h
//   - 03h00 : suppression définitive ABANDONED > 7 jours (anonymes) + EXPIRED > 7 jours
//   - Hebdomadaire : ACTIVE CLIENT → EXPIRED si lastActivity > 30 jours
//
// Checkout :
//   - Revalidation complète DANS la transaction (race condition safe)
//   - Cart passe en status CONVERTED
//   - StockMovement de type ORDER créé pour chaque article
//   - isOutOfStock mis à jour si stock atteint 0
// ============================================================================

// Type interne complet pour les requêtes incluant les relations nécessaires
type CartWithFullRelations = Prisma.CartGetPayload<{
  include: {
    items: {
      include: {
        product: {
          select: {
            id: true;
            name: true;
            photoUrl: true;
            price: true;
            discountPrice: true;
            isActive: true;
            isDeleted: true;
            stockQuantity: true;
            managerProfile: {
              select: { isActive: true; companyIsActive: true };
            };
          };
        };
      };
    };
  };
}>;

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);
  private readonly CART_CACHE_TTL = 600;
  private readonly MAX_QUANTITY = 100;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
    private readonly mail: MailService,
    private readonly cartGateway: CartGateway,
  ) {}

  // ==========================================================================
  // INCLUDE PRISMA — centralisé pour éviter la duplication
  // ==========================================================================

  private get cartInclude() {
    return {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              photoUrl: true,
              price: true,
              discountPrice: true,
              isActive: true,
              isDeleted: true,
              stockQuantity: true,
              managerProfile: {
                select: { isActive: true, companyIsActive: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' as const },
      },
    };
  }

  // ==========================================================================
  // CACHE
  // ==========================================================================

  private cartCacheKey(userId: string): string {
    return `cart:${userId}`;
  }

  private sessionCacheKey(sessionId: string): string {
    return `cart:session:${sessionId}`;
  }

  private async invalidateCartCache(
    userId?: string,
    sessionId?: string,
  ): Promise<void> {
    if (userId) await this.redisService.del(this.cartCacheKey(userId));
    if (sessionId) await this.redisService.del(this.sessionCacheKey(sessionId));
  }

  // ==========================================================================
  // RÈGLE DE VISIBILITÉ COMPLÈTE
  // ==========================================================================

  /**
   * Vérifie que le produit satisfait la règle de visibilité complète
   * product.isActive && !product.isDeleted && managerProfile.isActive && companyIsActive
   */
  private isProductVisible(product: {
    isActive: boolean;
    isDeleted: boolean;
    managerProfile: { isActive: boolean; companyIsActive: boolean } | null;
  }): boolean {
    return (
      product.isActive &&
      !product.isDeleted &&
      (product.managerProfile?.isActive ?? false) &&
      (product.managerProfile?.companyIsActive ?? false)
    );
  }

  // ==========================================================================
  // LECTURE - PANIER AUTHENTIFIÉ
  // ==========================================================================

  /**
   * Récupère ou crée le panier d'un utilisateur authentifié
   * Cache-Aside — NE PAS émettre WS sur simple lecture
   */
  async getOrCreateCart(userId: string): Promise<CartResponseDto> {
    const cached = await this.redisService.get<CartResponseDto>(
      this.cartCacheKey(userId),
    );
    if (cached) return cached;

    let cart = await this.prisma.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
      include: this.cartInclude,
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId, status: CartStatus.ACTIVE, lastActivity: new Date() },
        include: this.cartInclude,
      });
    }

    const dto = this.toCartResponseDto(cart);
    await this.redisService.set(
      this.cartCacheKey(userId),
      dto,
      this.CART_CACHE_TTL,
    );
    return dto;
  }

  // ==========================================================================
  // LECTURE - PANIER ANONYME
  // ==========================================================================

  /**
   * Récupère un panier anonyme par sessionId
   * Retourne un panier vide (nouveau) si aucun panier n'existe
   */
  async getAnonymousCart(sessionId: string): Promise<CartResponseDto> {
    const cached = await this.redisService.get<CartResponseDto>(
      this.sessionCacheKey(sessionId),
    );
    if (cached) return cached;

    let cart = await this.prisma.cart.findFirst({
      where: { sessionId, status: CartStatus.ACTIVE },
      include: this.cartInclude,
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: {
          sessionId,
          status: CartStatus.ACTIVE,
          lastActivity: new Date(),
        },
        include: this.cartInclude,
      });
    }

    const dto = this.toCartResponseDto(cart);
    await this.redisService.set(
      this.sessionCacheKey(sessionId),
      dto,
      this.CART_CACHE_TTL,
    );
    return dto;
  }

  // ==========================================================================
  // AJOUT AU PANIER - AUTHENTIFIÉ
  // ==========================================================================

  /**
   * Ajouter un produit au panier authentifié
   *
   * 1. Vérifier règle de visibilité complète
   * 2. Vérifier stockQuantity > 0
   * 3. Récupérer ou créer le panier ACTIVE
   * 4. Additionner si existant, créer si absent
   * 5. Limiter à min(nouvelle_quantite, stockQuantity, 100)
   * 6. Recalculer totalAmount et itemCount
   * 7. Invalider cache + émettre cart:updated sur user:{userId}
   */
  async addToCart(userId: string, dto: AddToCartDto): Promise<CartResponseDto> {
    const { productId, quantity } = dto;

    if (quantity > this.MAX_QUANTITY) {
      throw new BadRequestException(
        `La quantité ne peut pas dépasser ${this.MAX_QUANTITY}`,
      );
    }

    // Vérifier règle de visibilité complète
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        price: true,
        discountPrice: true,
        isActive: true,
        isDeleted: true,
        stockQuantity: true,
        managerProfile: {
          select: { isActive: true, companyIsActive: true },
        },
      },
    });

    if (!product) throw new NotFoundException('Produit non trouvé');

    if (!this.isProductVisible(product)) {
      throw new NotFoundException('Produit non trouvé ou non disponible');
    }

    if (product.stockQuantity <= 0) {
      throw new BadRequestException('Ce produit est en rupture de stock');
    }

    // Récupérer ou créer le panier ACTIVE
    let cart = await this.prisma.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId, status: CartStatus.ACTIVE, lastActivity: new Date() },
      });
    }

    const existingItem = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });

    const unitPrice = product.discountPrice ?? product.price;

    if (existingItem) {
      const newQuantity = Math.min(
        existingItem.quantity + quantity,
        product.stockQuantity,
        this.MAX_QUANTITY,
      );

      if (newQuantity <= existingItem.quantity) {
        throw new BadRequestException(
          `Quantité maximale atteinte. Stock disponible : ${product.stockQuantity}`,
        );
      }

      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: newQuantity,
          totalPrice: newQuantity * unitPrice,
        },
      });
    } else {
      const safeQuantity = Math.min(
        quantity,
        product.stockQuantity,
        this.MAX_QUANTITY,
      );
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity: safeQuantity,
          unitPrice,
          totalPrice: safeQuantity * unitPrice,
        },
      });
    }

    // Recalculer totalAmount et itemCount
    await this.recalculateCart(cart.id);
    await this.updateLastActivity(cart.id);

    // Invalider cache + charger panier mis à jour + émettre WS
    await this.invalidateCartCache(userId);
    const updatedCart = await this.getOrCreateCart(userId);

    // WS sur user:{userId} uniquement — pas admins
    this.cartGateway.emitCartUpdated(updatedCart, userId);

    return updatedCart;
  }

  // ==========================================================================
  // AJOUT AU PANIER - ANONYME
  // ==========================================================================

  /**
   * Ajouter un produit au panier anonyme
   */
  async addToAnonymousCart(
    sessionId: string,
    dto: AddToCartDto,
  ): Promise<CartResponseDto> {
    const { productId, quantity } = dto;

    if (quantity > this.MAX_QUANTITY) {
      throw new BadRequestException(
        `La quantité ne peut pas dépasser ${this.MAX_QUANTITY}`,
      );
    }

    // Vérifier règle de visibilité complète
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        price: true,
        discountPrice: true,
        isActive: true,
        isDeleted: true,
        stockQuantity: true,
        managerProfile: {
          select: { isActive: true, companyIsActive: true },
        },
      },
    });

    if (!product) throw new NotFoundException('Produit non trouvé');

    if (!this.isProductVisible(product)) {
      throw new NotFoundException('Produit non trouvé ou non disponible');
    }

    if (product.stockQuantity <= 0) {
      throw new BadRequestException('Ce produit est en rupture de stock');
    }

    // Récupérer ou créer le panier anonyme ACTIVE
    let cart = await this.prisma.cart.findFirst({
      where: { sessionId, status: CartStatus.ACTIVE },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: {
          sessionId,
          status: CartStatus.ACTIVE,
          lastActivity: new Date(),
        },
      });
    }

    const existingItem = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });

    const unitPrice = product.discountPrice ?? product.price;

    if (existingItem) {
      const newQuantity = Math.min(
        existingItem.quantity + quantity,
        product.stockQuantity,
        this.MAX_QUANTITY,
      );

      if (newQuantity <= existingItem.quantity) {
        throw new BadRequestException(
          `Quantité maximale atteinte. Stock disponible : ${product.stockQuantity}`,
        );
      }

      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: newQuantity,
          totalPrice: newQuantity * unitPrice,
        },
      });
    } else {
      const safeQuantity = Math.min(
        quantity,
        product.stockQuantity,
        this.MAX_QUANTITY,
      );
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity: safeQuantity,
          unitPrice,
          totalPrice: safeQuantity * unitPrice,
        },
      });
    }

    // Recalculer totalAmount et itemCount
    await this.recalculateCart(cart.id);
    await this.updateLastActivity(cart.id);

    // Invalider cache
    await this.invalidateCartCache(undefined, sessionId);
    const updatedCart = await this.getAnonymousCart(sessionId);

    // PAS de WebSocket pour panier anonyme (pas de room user)
    return updatedCart;
  }

  // ==========================================================================
  // MODIFICATION QUANTITÉ - AUTHENTIFIÉ
  // ==========================================================================

  async updateCartItem(
    userId: string,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    const { quantity } = dto;

    if (quantity < 1 || quantity > this.MAX_QUANTITY) {
      throw new BadRequestException(
        `La quantité doit être entre 1 et ${this.MAX_QUANTITY}`,
      );
    }

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId, status: CartStatus.ACTIVE } },
      include: {
        product: {
          select: {
            stockQuantity: true,
            isActive: true,
            isDeleted: true,
            managerProfile: {
              select: { isActive: true, companyIsActive: true },
            },
          },
        },
        cart: { select: { id: true } },
      },
    });

    if (!item) throw new NotFoundException('Article non trouvé dans le panier');

    // Vérifier que le produit est toujours visible
    if (!this.isProductVisible(item.product)) {
      await this.prisma.cartItem.update({
        where: { id: itemId },
        data: { isUnavailable: true },
      });
      throw new BadRequestException("Ce produit n'est plus disponible");
    }

    if (quantity > item.product.stockQuantity) {
      throw new BadRequestException(
        `Stock insuffisant. Maximum disponible : ${item.product.stockQuantity}`,
      );
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: {
        quantity,
        totalPrice: quantity * item.unitPrice,
      },
    });

    await this.recalculateCart(item.cart.id);
    await this.updateLastActivity(item.cart.id);
    await this.invalidateCartCache(userId);

    const updatedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartUpdated(updatedCart, userId);
    return updatedCart;
  }

  // ==========================================================================
  // MODIFICATION QUANTITÉ - ANONYME
  // ==========================================================================

  async updateAnonymousCartItem(
    sessionId: string,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    const { quantity } = dto;

    if (quantity < 1 || quantity > this.MAX_QUANTITY) {
      throw new BadRequestException(
        `La quantité doit être entre 1 et ${this.MAX_QUANTITY}`,
      );
    }

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { sessionId, status: CartStatus.ACTIVE } },
      include: {
        product: {
          select: {
            stockQuantity: true,
            isActive: true,
            isDeleted: true,
            managerProfile: {
              select: { isActive: true, companyIsActive: true },
            },
          },
        },
        cart: { select: { id: true } },
      },
    });

    if (!item) throw new NotFoundException('Article non trouvé dans le panier');

    // Vérifier que le produit est toujours visible
    if (!this.isProductVisible(item.product)) {
      await this.prisma.cartItem.update({
        where: { id: itemId },
        data: { isUnavailable: true },
      });
      throw new BadRequestException("Ce produit n'est plus disponible");
    }

    if (quantity > item.product.stockQuantity) {
      throw new BadRequestException(
        `Stock insuffisant. Maximum disponible : ${item.product.stockQuantity}`,
      );
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: {
        quantity,
        totalPrice: quantity * item.unitPrice,
      },
    });

    await this.recalculateCart(item.cart.id);
    await this.updateLastActivity(item.cart.id);
    await this.invalidateCartCache(undefined, sessionId);

    const updatedCart = await this.getAnonymousCart(sessionId);
    // PAS de WebSocket pour panier anonyme
    return updatedCart;
  }

  // ==========================================================================
  // SUPPRESSION ARTICLE - AUTHENTIFIÉ
  // ==========================================================================

  async removeFromCart(
    userId: string,
    itemId: string,
  ): Promise<CartResponseDto> {
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId, status: CartStatus.ACTIVE } },
      include: { cart: { select: { id: true } } },
    });

    if (!item) throw new NotFoundException('Article non trouvé dans le panier');

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    await this.recalculateCart(item.cart.id);
    await this.updateLastActivity(item.cart.id);
    await this.invalidateCartCache(userId);

    const updatedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartUpdated(updatedCart, userId);
    return updatedCart;
  }

  // ==========================================================================
  // SUPPRESSION ARTICLE - ANONYME
  // ==========================================================================

  async removeFromAnonymousCart(
    sessionId: string,
    itemId: string,
  ): Promise<CartResponseDto> {
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { sessionId, status: CartStatus.ACTIVE } },
      include: { cart: { select: { id: true } } },
    });

    if (!item) throw new NotFoundException('Article non trouvé dans le panier');

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    await this.recalculateCart(item.cart.id);
    await this.updateLastActivity(item.cart.id);
    await this.invalidateCartCache(undefined, sessionId);

    const updatedCart = await this.getAnonymousCart(sessionId);
    return updatedCart;
  }

  // ==========================================================================
  // VIDER LE PANIER - AUTHENTIFIÉ
  // ==========================================================================

  async clearCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
    });

    if (!cart) throw new NotFoundException('Panier non trouvé');

    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await this.prisma.cart.update({
      where: { id: cart.id },
      data: { totalAmount: 0, itemCount: 0, lastActivity: new Date() },
    });

    await this.invalidateCartCache(userId);

    const updatedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartCleared(userId);
    return updatedCart;
  }

  // ==========================================================================
  // VIDER LE PANIER - ANONYME
  // ==========================================================================

  async clearAnonymousCart(sessionId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findFirst({
      where: { sessionId, status: CartStatus.ACTIVE },
    });

    if (!cart) throw new NotFoundException('Panier non trouvé');

    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await this.prisma.cart.update({
      where: { id: cart.id },
      data: { totalAmount: 0, itemCount: 0, lastActivity: new Date() },
    });

    await this.invalidateCartCache(undefined, sessionId);

    const updatedCart = await this.getAnonymousCart(sessionId);
    return updatedCart;
  }

  // ==========================================================================
  // REVALIDATION AVANT CHECKOUT
  // ==========================================================================

  /**
   * Revalider chaque article du panier
   * Met à jour les flags isUnavailable, priceChanged, stockChanged en base
   * Retourne le panier avec flags à jour
   */
  async revalidateCartItems(userId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                price: true,
                discountPrice: true,
                isActive: true,
                isDeleted: true,
                stockQuantity: true,
                managerProfile: {
                  select: { isActive: true, companyIsActive: true },
                },
              },
            },
          },
        },
      },
    });

    if (!cart) throw new NotFoundException('Panier non trouvé');

    for (const item of cart.items) {
      const currentPrice = item.product.discountPrice ?? item.product.price;
      const isUnavailable = !this.isProductVisible(item.product);
      const priceChanged = currentPrice !== item.unitPrice;
      const stockChanged = item.product.stockQuantity < item.quantity;

      await this.prisma.cartItem.update({
        where: { id: item.id },
        data: { isUnavailable, priceChanged, stockChanged },
      });
    }

    await this.invalidateCartCache(userId);
    return this.getOrCreateCart(userId);
  }

  // ==========================================================================
  // CHECKOUT
  // ==========================================================================

  /**
   * Convertir le panier en commande
   * Workflow :
   * - Panier non vide
   * - Aucun isUnavailable ni stockChanged
   * - Tout dans une transaction atomique
   * - Revalidation finale dans la transaction (race condition safe)
   * - Cart passe en CONVERTED
   * - StockMovement ORDER créé pour chaque article
   * - isOutOfStock mis à jour si stock = 0
   */
  async convertToOrder(
    userId: string,
  ): Promise<{ orderId: string; orderNumber: string }> {
    // Revalider d'abord les articles hors transaction
    const cart = await this.revalidateCartItems(userId);

    if (cart.items.length === 0) {
      throw new BadRequestException('Le panier est vide');
    }

    const blockedItems = cart.items.filter(
      (i) => i.isUnavailable || i.stockChanged,
    );
    if (blockedItems.length > 0) {
      throw new BadRequestException(
        `${blockedItems.length} article(s) bloquent la commande (indisponible ou stock insuffisant)`,
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true, phone: true, email: true },
    });

    const clientName = user ? `${user.firstName} ${user.lastName}`.trim() : '';
    const clientPhone = user?.phone ?? '';
    const clientEmail = user?.email ?? '';

    const result = await this.prisma.$transaction(async (tx) => {
      // Charger le panier DANS la transaction pour éviter la race condition
      const freshCart = await tx.cart.findFirst({
        where: { userId, status: CartStatus.ACTIVE },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  discountPrice: true,
                  isActive: true,
                  isDeleted: true,
                  stockQuantity: true,
                  managerProfileId: true,
                  managerProfile: {
                    select: { isActive: true, companyIsActive: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!freshCart || freshCart.items.length === 0) {
        throw new BadRequestException('Le panier est vide');
      }

      // Revalidation finale dans la transaction
      for (const item of freshCart.items) {
        if (!this.isProductVisible(item.product)) {
          throw new BadRequestException(
            `Le produit "${item.product.name}" n'est plus disponible`,
          );
        }
        if (item.product.stockQuantity < item.quantity) {
          throw new BadRequestException(
            `Stock insuffisant pour "${item.product.name}". Disponible : ${item.product.stockQuantity}`,
          );
        }
      }

      const totalAmount = freshCart.items.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0,
      );

      const orderNumber = await this.generateOrderNumber(tx);

      const order = await tx.order.create({
        data: {
          orderNumber,
          clientId: userId,
          clientName,
          clientPhone,
          clientEmail,
          totalAmount,
          subtotal: totalAmount,
          paymentStatus: PaymentStatus.PENDING,
          orderStatus: OrderStatus.PENDING,
          items: {
            create: freshCart.items.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              subtotal: item.unitPrice * item.quantity,
              managerProfileId: item.product.managerProfileId,
            })),
          },
        },
      });

      // Décrémenter le stock + créer StockMovement ORDER
      for (const item of freshCart.items) {
        const oldStock = item.product.stockQuantity;
        const newStock = oldStock - item.quantity;

        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: { decrement: item.quantity },
            totalSold: { increment: item.quantity },
            isOutOfStock: newStock <= 0,
          },
        });

        await tx.stockMovement.create({
          data: {
            product: { connect: { id: item.productId } },
            quantity: item.quantity,
            oldStock,
            newStock,
            type: StockMovementType.ORDER,
            reason: `Commande ${orderNumber}`,
            reference: order.id,
            createdBy: userId,
          },
        });
      }

      // Passer le Cart en CONVERTED
      await tx.cart.update({
        where: { id: freshCart.id },
        data: {
          status: CartStatus.CONVERTED,
          totalAmount: 0,
          itemCount: 0,
        },
      });

      // Vider les CartItem du panier converti
      await tx.cartItem.deleteMany({ where: { cartId: freshCart.id } });

      // Créer l'historique de commande
      await tx.orderHistory.create({
        data: {
          orderId: order.id,
          status: OrderStatus.PENDING,
          description: 'Commande créée depuis le panier',
          changedBy: userId,
        },
      });

      const managerProfileIds = [
        ...new Set(
          freshCart.items
            .map((i) => i.product.managerProfileId)
            .filter(Boolean),
        ),
      ];

      return { orderId: order.id, orderNumber, totalAmount, managerProfileIds };
    });

    // Post-transaction asynchrone
    await this.invalidateCartCache(userId);
    await this.redisService.delPattern(`orders:${userId}*`);

    // Email de confirmation
    await this.queueService.addEmailJob({
      to: [clientEmail],
      subject: `Confirmation de commande #${result.orderNumber}`,
      html: this.mail.renderOrderConfirmationHtml({
        clientName: clientName || 'client',
        orderNumber: result.orderNumber,
        totalAmount: result.totalAmount,
        orderUrl: `${process.env.FRONTEND_URL || ''}/orders/${result.orderId}`,
        companyName: process.env.COMPANY_NAME || 'SuGu',
      }),
      metadata: {
        type: 'ORDER_CONFIRMATION',
        source: 'cart',
        jobId: result.orderId,
      },
    });

    // WS cart:converted sur user:{userId}
    this.cartGateway.emitCartConverted({}, userId, {
      orderId: result.orderId,
      orderNumber: result.orderNumber,
      totalAmount: result.totalAmount,
    });

    // WS order:created sur les rooms company des managers concernés
    for (const managerProfileId of result.managerProfileIds) {
      this.cartGateway.emitOrderCreated(
        result.orderId,
        result.orderNumber,
        managerProfileId,
      );
    }

    this.logger.log(
      `Commande ${result.orderNumber} créée depuis le panier de ${userId}`,
    );
    return { orderId: result.orderId, orderNumber: result.orderNumber };
  }

  // ==========================================================================
  // FUSION PANIER ANONYME POST-LOGIN
  // ==========================================================================

  /**
   * Fusionner le panier anonyme avec le panier CLIENT après login
   * Workflow :
   * - Limiter à min(cumul, stockQuantity, 100)
   * - Règle de visibilité complète sur chaque article
   * - Ignorer les articles invisibles sans erreur
   * - Supprimer le panier anonyme après fusion
   * - Revalider les flags après fusion
   */
  async mergeCarts(
    sessionId: string,
    userId: string,
  ): Promise<{ cart: CartResponseDto; mergedCount: number }> {
    const anonymousCart = await this.prisma.cart.findFirst({
      where: { sessionId, status: CartStatus.ACTIVE },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                price: true,
                discountPrice: true,
                isActive: true,
                isDeleted: true,
                stockQuantity: true,
                managerProfile: {
                  select: { isActive: true, companyIsActive: true },
                },
              },
            },
          },
        },
      },
    });

    if (!anonymousCart || anonymousCart.items.length === 0) {
      return { cart: await this.getOrCreateCart(userId), mergedCount: 0 };
    }

    let userCart = await this.prisma.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
      include: { items: true },
    });

    if (!userCart) {
      userCart = await this.prisma.cart.create({
        data: { userId, status: CartStatus.ACTIVE, lastActivity: new Date() },
        include: { items: true },
      });
    }

    let mergedCount = 0;

    for (const anonItem of anonymousCart.items) {
      // Vérifier la règle de visibilité complète
      if (!this.isProductVisible(anonItem.product)) {
        continue;
      }

      const unitPrice =
        anonItem.product.discountPrice ?? anonItem.product.price;
      const existingItem = userCart.items.find(
        (i) => i.productId === anonItem.productId,
      );

      if (existingItem) {
        const newQuantity = Math.min(
          existingItem.quantity + anonItem.quantity,
          anonItem.product.stockQuantity,
          this.MAX_QUANTITY,
        );

        if (newQuantity > existingItem.quantity) {
          await this.prisma.cartItem.update({
            where: { id: existingItem.id },
            data: {
              quantity: newQuantity,
              totalPrice: newQuantity * existingItem.unitPrice,
            },
          });
          mergedCount++;
        }
      } else {
        const safeQuantity = Math.min(
          anonItem.quantity,
          anonItem.product.stockQuantity,
          this.MAX_QUANTITY,
        );

        await this.prisma.cartItem.create({
          data: {
            cartId: userCart.id,
            productId: anonItem.productId,
            quantity: safeQuantity,
            unitPrice,
            totalPrice: safeQuantity * unitPrice,
          },
        });
        mergedCount++;
      }
    }

    // Supprimer le panier anonyme et ses items
    await this.prisma.cartItem.deleteMany({
      where: { cartId: anonymousCart.id },
    });
    await this.prisma.cart.delete({ where: { id: anonymousCart.id } });

    await this.recalculateCart(userCart.id);
    await this.invalidateCartCache(userId, sessionId);

    // Revalider les flags après fusion
    await this.revalidateCartItems(userId);

    const mergedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartUpdated(mergedCart, userId);

    this.logger.log(
      `Fusion panier: ${mergedCount} articles fusionnés pour ${userId}`,
    );
    return { cart: mergedCart, mergedCount };
  }

  // ==========================================================================
  // PROPAGATION DEPUIS PRODUCTS SERVICE
  // ==========================================================================

  /**
   * Appelé par ProductsService quand un produit est désactivé
   * Marque isUnavailable=true sur tous les CartItem liés
   */
  async propagateProductDeactivation(productId: string): Promise<void> {
    const result = await this.prisma.cartItem.updateMany({
      where: { productId, cart: { status: CartStatus.ACTIVE } },
      data: { isUnavailable: true },
    });

    if (result.count > 0) {
      const affectedCarts = await this.prisma.cart.findMany({
        where: {
          status: CartStatus.ACTIVE,
          items: { some: { productId } },
        },
        select: { userId: true },
      });

      for (const cart of affectedCarts) {
        if (cart.userId) {
          await this.invalidateCartCache(cart.userId);
          this.cartGateway.emitItemUnavailable(cart.userId, productId);
        }
      }
    }

    this.logger.log(
      `Propagation désactivation: ${result.count} CartItems marqués isUnavailable pour produit ${productId}`,
    );
  }

  /**
   * Appelé par ProductsService quand le prix d'un produit change
   * Marque priceChanged=true sur tous les CartItem liés
   */
  async propagatePriceChange(productId: string): Promise<void> {
    const result = await this.prisma.cartItem.updateMany({
      where: { productId, cart: { status: CartStatus.ACTIVE } },
      data: { priceChanged: true },
    });

    if (result.count > 0) {
      const affectedCarts = await this.prisma.cart.findMany({
        where: { status: CartStatus.ACTIVE, items: { some: { productId } } },
        select: { userId: true },
      });

      for (const cart of affectedCarts) {
        if (cart.userId) {
          await this.invalidateCartCache(cart.userId);
          this.cartGateway.emitPriceChanged(cart.userId, productId);
        }
      }
    }

    this.logger.log(
      `Propagation prix: ${result.count} CartItems marqués priceChanged pour produit ${productId}`,
    );
  }

  /**
   * Appelé par ProductsService quand le stock d'un produit change
   */
  async propagateStockChange(
    productId: string,
    newStock: number,
  ): Promise<void> {
    const result = await this.prisma.cartItem.updateMany({
      where: {
        productId,
        cart: { status: CartStatus.ACTIVE },
        quantity: { gt: newStock },
      },
      data: { stockChanged: true },
    });

    if (result.count > 0) {
      const affectedCarts = await this.prisma.cart.findMany({
        where: {
          status: CartStatus.ACTIVE,
          items: { some: { productId, quantity: { gt: newStock } } },
        },
        select: { userId: true },
      });

      for (const cart of affectedCarts) {
        if (cart.userId) {
          await this.invalidateCartCache(cart.userId);
          this.cartGateway.emitStockChanged(cart.userId, productId);
        }
      }
    }

    this.logger.log(
      `Propagation stock: ${result.count} CartItems marqués stockChanged pour produit ${productId}`,
    );
  }

  // ==========================================================================
  // CRONS
  // ==========================================================================

  /**
   * 02h00 quotidien : ACTIVE → ABANDONED si lastActivity > 24h
   */
  async markAbandonedCarts(): Promise<void> {
    const threshold = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const result = await this.prisma.cart.updateMany({
      where: { status: CartStatus.ACTIVE, lastActivity: { lt: threshold } },
      data: { status: CartStatus.ABANDONED },
    });

    this.logger.log(`[CRON 02h00] ${result.count} paniers passés en ABANDONED`);
  }

  /**
   * 03h00 quotidien : supprimer définitivement les paniers ABANDONED > 7 jours
   * Paniers anonymes uniquement
   */
  async cleanupAbandonedCarts(): Promise<void> {
    const threshold = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const carts = await this.prisma.cart.findMany({
      where: {
        status: CartStatus.ABANDONED,
        userId: null,
        lastActivity: { lt: threshold },
      },
      select: { id: true },
    });

    if (carts.length > 0) {
      const ids = carts.map((c) => c.id);
      await this.prisma.cartItem.deleteMany({ where: { cartId: { in: ids } } });
      await this.prisma.cart.deleteMany({ where: { id: { in: ids } } });
    }

    this.logger.log(
      `[CRON 03h00] ${carts.length} paniers anonymes ABANDONED supprimés`,
    );
  }

  /**
   * Hebdomadaire (dimanche 01h00) : ACTIVE CLIENT → EXPIRED si lastActivity > 30 jours
   */
  async expireClientCarts(): Promise<void> {
    const threshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const carts = await this.prisma.cart.findMany({
      where: {
        status: CartStatus.ACTIVE,
        userId: { not: null },
        lastActivity: { lt: threshold },
      },
      select: { id: true, userId: true },
    });

    if (carts.length > 0) {
      const ids = carts.map((c) => c.id);
      await this.prisma.cart.updateMany({
        where: { id: { in: ids } },
        data: { status: CartStatus.EXPIRED },
      });

      for (const cart of carts) {
        if (cart.userId) {
          await this.invalidateCartCache(cart.userId);
          this.cartGateway.emitCartExpired(cart.userId);
        }
      }
    }

    this.logger.log(
      `[CRON hebdo] ${carts.length} paniers CLIENT passés en EXPIRED`,
    );
  }

  // ==========================================================================
  // UTILITAIRES PRIVÉS
  // ==========================================================================

  private async recalculateCart(cartId: string): Promise<void> {
    const aggregation = await this.prisma.cartItem.aggregate({
      where: { cartId },
      _sum: { totalPrice: true, quantity: true },
    });

    await this.prisma.cart.update({
      where: { id: cartId },
      data: {
        totalAmount: aggregation._sum.totalPrice ?? 0,
        itemCount: aggregation._sum.quantity ?? 0,
      },
    });
  }

  private async updateLastActivity(cartId: string): Promise<void> {
    await this.prisma.cart.update({
      where: { id: cartId },
      data: { lastActivity: new Date() },
    });
  }

  private async generateOrderNumber(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const now = new Date();
    const prefix = 'CMD';
    const year = now.getFullYear().toString().slice(-2);
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const count = await tx.order.count({
      where: { createdAt: { gte: startOfDay } },
    });
    return `${prefix}${year}${month}${day}-${(count + 1).toString().padStart(4, '0')}`;
  }

  private toCartResponseDto(cart: CartWithFullRelations): CartResponseDto {
    const items: CartItemResponseDto[] = cart.items.map((item) => {
      const currentPrice =
        item.product?.discountPrice ?? item.product?.price ?? item.unitPrice;

      return {
        id: item.id,
        productId: item.productId,
        productName: item.product?.name ?? 'Produit inconnu',
        productImage: item.product?.photoUrl ?? null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.unitPrice * item.quantity,
        currentPrice,
        priceChanged: item.priceChanged,
        isUnavailable: item.isUnavailable,
        stockChanged: item.stockChanged,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      };
    });

    return {
      id: cart.id,
      userId: cart.userId ?? undefined,
      items,
      totalItems: items.reduce((s, i) => s + i.quantity, 0),
      totalAmount: items.reduce((s, i) => s + i.subtotal, 0),
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
    };
  }
}
