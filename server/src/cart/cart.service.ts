// cart.service.ts
// ============================================================================
// CART SERVICE - Version complète avec types Prisma natifs
// ============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/cache/redis.service';
import {
  AddToCartDto,
  UpdateCartItemDto,
  CartResponseDto,
  CartItemResponseDto,
} from './dto';
import { CartGateway } from './cart.gateway';
import {
  AppEventsService,
  OrdersRealtimeEvent,
  OrderWithRelations,
} from '@/common/events/app-events.service';
import {
  OrderStatus,
  PaymentStatus,
  StockMovementType,
  CartStatus,
  Prisma,
  Product,
  Cart,
  CartItem,
} from '@prisma/client';

// ============================================================================
// TYPES INTERNES
// ============================================================================

type CartWithFullRelations = Prisma.CartGetPayload<{
  include: {
    items: {
      include: {
        product: {
          include: {
            managerProfile: {
              select: { isActive: true; companyIsActive: true };
            };
          };
        };
      };
    };
  };
}>;

interface ProductWithVisibility extends Product {
  managerProfile: { isActive: boolean; companyIsActive: boolean } | null;
}

interface CartItemWithProduct extends CartItem {
  product: ProductWithVisibility;
}

// ============================================================================

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);
  private readonly CART_CACHE_TTL = 600;
  private readonly MAX_QUANTITY = 100;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cartGateway: CartGateway,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==========================================================================
  // INCLUDE PRISMA — centralisé
  // ==========================================================================

  private get cartInclude() {
    return {
      items: {
        include: {
          product: {
            include: {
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

  private isProductVisible(product: ProductWithVisibility): boolean {
    return (
      product.isActive &&
      !product.isDeleted &&
      (product.managerProfile?.isActive ?? false) &&
      (product.managerProfile?.companyIsActive ?? false)
    );
  }

  // ==========================================================================
  // RÉCUPÉRATION / CRÉATION PANIER
  // ==========================================================================

  async getOrCreateCart(userId: string): Promise<CartResponseDto> {
    const cached = await this.redisService.get<CartResponseDto>(
      this.cartCacheKey(userId),
    );
    if (cached) return cached;

    let cart = await this.prisma.cart.findFirst({
      where: { userId },
      include: this.cartInclude,
    });

    if (cart && cart.status !== CartStatus.ACTIVE) {
      cart = await this.prisma.cart.update({
        where: { id: cart.id },
        data: {
          status: CartStatus.ACTIVE,
          lastActivity: new Date(),
        },
        include: this.cartInclude,
      });
    }

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: {
          userId,
          status: CartStatus.ACTIVE,
          lastActivity: new Date(),
        },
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

  async getAnonymousCart(sessionId: string): Promise<CartResponseDto> {
    const cached = await this.redisService.get<CartResponseDto>(
      this.sessionCacheKey(sessionId),
    );
    if (cached) return cached;

    let cart = await this.prisma.cart.findFirst({
      where: { sessionId },
      include: this.cartInclude,
    });

    if (cart && cart.status !== CartStatus.ACTIVE) {
      cart = await this.prisma.cart.update({
        where: { id: cart.id },
        data: {
          status: CartStatus.ACTIVE,
          lastActivity: new Date(),
          totalAmount: 0,
          itemCount: 0,
        },
        include: this.cartInclude,
      });
    }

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
  // FUSION DES PANIERS
  // ==========================================================================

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
              include: {
                managerProfile: {
                  select: { isActive: true, companyIsActive: true },
                },
              },
            },
          },
        },
      },
    });

    let userCart = await this.prisma.cart.findFirst({
      where: { userId },
      include: { items: true },
    });

    if (userCart && userCart.status !== CartStatus.ACTIVE) {
      userCart = await this.prisma.cart.update({
        where: { id: userCart.id },
        data: {
          status: CartStatus.ACTIVE,
          lastActivity: new Date(),
          totalAmount: 0,
          itemCount: 0,
        },
        include: { items: true },
      });
    }

    if (!userCart) {
      userCart = await this.prisma.cart.create({
        data: {
          userId,
          status: CartStatus.ACTIVE,
          lastActivity: new Date(),
        },
        include: { items: true },
      });
    }

    let mergedCount = 0;

    if (anonymousCart && anonymousCart.items.length > 0) {
      for (const anonItem of anonymousCart.items) {
        if (!this.isProductVisible(anonItem.product)) {
          continue;
        }

        const unitPrice =
          anonItem.product.discountPrice ?? anonItem.product.price;
        const existingItem = userCart.items.find(
          (i) => i.productId === anonItem.productId,
        );

        if (existingItem) {
          const stockAvailable = anonItem.product.stockQuantity;
          const newQuantity = Math.min(
            existingItem.quantity + anonItem.quantity,
            stockAvailable,
            this.MAX_QUANTITY,
          );

          if (newQuantity > existingItem.quantity && newQuantity > 0) {
            const updateData: any = {
              quantity: newQuantity,
              totalPrice: newQuantity * unitPrice,
            };

            if (existingItem.unitPrice !== unitPrice) {
              updateData.unitPrice = unitPrice;
              updateData.priceChanged = true;
            }

            await this.prisma.cartItem.update({
              where: { id: existingItem.id },
              data: updateData,
            });
            mergedCount++;
          }
        } else {
          const safeQuantity = Math.min(
            anonItem.quantity,
            anonItem.product.stockQuantity,
            this.MAX_QUANTITY,
          );

          if (safeQuantity > 0) {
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
      }

      await this.prisma.cartItem.deleteMany({
        where: { cartId: anonymousCart.id },
      });
      await this.prisma.cart.delete({ where: { id: anonymousCart.id } });
    }

    await this.recalculateCart(userCart.id);
    await this.updateLastActivity(userCart.id);
    await this.invalidateCartCache(userId, sessionId);
    await this.revalidateCartItems(userId);

    const mergedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartUpdated(mergedCart, userId);

    this.logger.log(
      `Fusion panier: ${mergedCount} articles fusionnés pour ${userId}`,
    );

    return { cart: mergedCart, mergedCount };
  }

  // ==========================================================================
  // AJOUT AU PANIER - AUTHENTIFIÉ
  // ==========================================================================

  async addToCart(userId: string, dto: AddToCartDto): Promise<CartResponseDto> {
    const { productId, quantity } = dto;

    if (quantity > this.MAX_QUANTITY) {
      throw new BadRequestException(
        `La quantité ne peut pas dépasser ${this.MAX_QUANTITY}`,
      );
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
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

    await this.recalculateCart(cart.id);
    await this.updateLastActivity(cart.id);
    await this.invalidateCartCache(userId);

    const updatedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartUpdated(updatedCart, userId);

    return updatedCart;
  }

  // ==========================================================================
  // AJOUT AU PANIER - ANONYME
  // ==========================================================================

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

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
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

    await this.recalculateCart(cart.id);
    await this.updateLastActivity(cart.id);
    await this.invalidateCartCache(undefined, sessionId);

    const updatedCart = await this.getAnonymousCart(sessionId);
    return updatedCart;
  }

  // ==========================================================================
  // MODIFICATION QUANTITÉ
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

    const existingItem = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId, status: CartStatus.ACTIVE } },
      include: {
        product: {
          include: {
            managerProfile: {
              select: { isActive: true, companyIsActive: true },
            },
          },
        },
        cart: { select: { id: true } },
      },
    });

    if (!existingItem) {
      throw new NotFoundException('Article non trouvé dans le panier');
    }

    if (existingItem.quantity === quantity) {
      this.logger.debug(
        `Item ${itemId} already has quantity ${quantity}, returning existing cart`,
      );
      const cart = await this.getOrCreateCart(userId);
      this.cartGateway.emitCartUpdated(cart, userId);
      return cart;
    }

    if (!this.isProductVisible(existingItem.product)) {
      await this.prisma.cartItem.update({
        where: { id: itemId },
        data: { isUnavailable: true },
      });
      throw new BadRequestException("Ce produit n'est plus disponible");
    }

    if (quantity > existingItem.product.stockQuantity) {
      throw new BadRequestException(
        `Stock insuffisant. Maximum disponible : ${existingItem.product.stockQuantity}`,
      );
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: {
        quantity,
        totalPrice: quantity * existingItem.unitPrice,
      },
    });

    await this.recalculateCart(existingItem.cart.id);
    await this.updateLastActivity(existingItem.cart.id);
    await this.invalidateCartCache(userId);

    const updatedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartUpdated(updatedCart, userId);
    return updatedCart;
  }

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

    const existingItem = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { sessionId, status: CartStatus.ACTIVE } },
      include: {
        product: {
          include: {
            managerProfile: {
              select: { isActive: true, companyIsActive: true },
            },
          },
        },
        cart: { select: { id: true } },
      },
    });

    if (!existingItem) {
      throw new NotFoundException('Article non trouvé dans le panier');
    }

    if (existingItem.quantity === quantity) {
      this.logger.debug(
        `Anonymous item ${itemId} already has quantity ${quantity}`,
      );
      return this.getAnonymousCart(sessionId);
    }

    if (!this.isProductVisible(existingItem.product)) {
      await this.prisma.cartItem.update({
        where: { id: itemId },
        data: { isUnavailable: true },
      });
      throw new BadRequestException("Ce produit n'est plus disponible");
    }

    if (quantity > existingItem.product.stockQuantity) {
      throw new BadRequestException(
        `Stock insuffisant. Maximum disponible : ${existingItem.product.stockQuantity}`,
      );
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: {
        quantity,
        totalPrice: quantity * existingItem.unitPrice,
      },
    });

    await this.recalculateCart(existingItem.cart.id);
    await this.updateLastActivity(existingItem.cart.id);
    await this.invalidateCartCache(undefined, sessionId);

    const updatedCart = await this.getAnonymousCart(sessionId);
    return updatedCart;
  }

  // ==========================================================================
  // SUPPRESSION ARTICLE
  // ==========================================================================

  async removeFromCart(
    userId: string,
    itemId: string,
  ): Promise<CartResponseDto> {
    const existingItem = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId, status: CartStatus.ACTIVE } },
      include: { cart: { select: { id: true } } },
    });

    if (!existingItem) {
      this.logger.debug(
        `Item ${itemId} already removed, returning existing cart`,
      );
      const cart = await this.getOrCreateCart(userId);
      this.cartGateway.emitCartUpdated(cart, userId);
      return cart;
    }

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    await this.recalculateCart(existingItem.cart.id);
    await this.updateLastActivity(existingItem.cart.id);
    await this.invalidateCartCache(userId);

    const updatedCart = await this.getOrCreateCart(userId);
    this.cartGateway.emitCartUpdated(updatedCart, userId);
    return updatedCart;
  }

  async removeFromAnonymousCart(
    sessionId: string,
    itemId: string,
  ): Promise<CartResponseDto> {
    const existingItem = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { sessionId, status: CartStatus.ACTIVE } },
      include: { cart: { select: { id: true } } },
    });

    if (!existingItem) {
      this.logger.debug(`Anonymous item ${itemId} already removed`);
      return this.getAnonymousCart(sessionId);
    }

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    await this.recalculateCart(existingItem.cart.id);
    await this.updateLastActivity(existingItem.cart.id);
    await this.invalidateCartCache(undefined, sessionId);

    const updatedCart = await this.getAnonymousCart(sessionId);
    return updatedCart;
  }

  // ==========================================================================
  // VIDER LE PANIER
  // ==========================================================================

  async clearCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
      include: { items: true },
    });

    if (!cart) {
      throw new NotFoundException('Panier non trouvé');
    }

    if (cart.items.length === 0) {
      this.logger.debug(
        `Cart for user ${userId} is already empty, returning existing cart`,
      );
      const existingCart = await this.getOrCreateCart(userId);
      this.cartGateway.emitCartCleared(userId);
      return existingCart;
    }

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

  async clearAnonymousCart(sessionId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findFirst({
      where: { sessionId, status: CartStatus.ACTIVE },
      include: { items: true },
    });

    if (!cart) {
      throw new NotFoundException('Panier non trouvé');
    }

    if (cart.items.length === 0) {
      this.logger.debug(
        `Anonymous cart for session ${sessionId} is already empty`,
      );
      return this.getAnonymousCart(sessionId);
    }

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
  // REVALIDATION
  // ==========================================================================

  async revalidateCartItems(userId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
      include: {
        items: {
          include: {
            product: {
              include: {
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
  // CHECKOUT - avec émission directe de l'ordre Prisma
  // ==========================================================================

  async convertToOrder(
    userId: string,
  ): Promise<{ orderId: string; orderNumber: string }> {
    const existingOrder = await this.prisma.order.findFirst({
      where: {
        clientId: userId,
        orderStatus: { in: [OrderStatus.PENDING, OrderStatus.PROCESSING] },
        createdAt: { gte: new Date(Date.now() - 5 * 60 * 1000) },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingOrder) {
      this.logger.debug(
        `Returning existing recent order ${existingOrder.orderNumber} for user ${userId}`,
      );
      return {
        orderId: existingOrder.id,
        orderNumber: existingOrder.orderNumber,
      };
    }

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
      const freshCart = await tx.cart.findFirst({
        where: { userId, status: CartStatus.ACTIVE },
        include: {
          items: {
            include: {
              product: {
                include: {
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

      // Création de la commande avec TOUTES les relations incluses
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
        include: {
          client: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  managerProfileId: true,
                },
              },
            },
          },
          history: true,
        },
      });

      // Décrémentation du stock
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

      await tx.cart.update({
        where: { id: freshCart.id },
        data: {
          status: CartStatus.CONVERTED,
          totalAmount: 0,
          itemCount: 0,
        },
      });

      await tx.cartItem.deleteMany({ where: { cartId: freshCart.id } });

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

      return {
        order,
        managerProfileIds,
      };
    });

    await this.invalidateCartCache(userId);
    await this.redisService.delPattern(`orders:${userId}*`);

    this.cartGateway.emitCartConverted({}, userId, {
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      totalAmount: result.order.totalAmount,
    });

    // Émission directe de l'ordre Prisma
    for (const managerProfileId of result.managerProfileIds) {
      this.appEvents.emitOrders({
        type: 'order:created',
        order: result.order as OrderWithRelations,
        clientId: userId,
        triggeredBy: userId,
        orderNumber: result.order.orderNumber,
      });
    }

    this.logger.log(
      `Commande ${result.order.orderNumber} créée depuis le panier de ${userId}`,
    );
    return {
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
    };
  }

  // ==========================================================================
  // PROPAGATION DEPUIS PRODUCTS SERVICE
  // ==========================================================================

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

  async markAbandonedCarts(): Promise<void> {
    const threshold = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const result = await this.prisma.cart.updateMany({
      where: { status: CartStatus.ACTIVE, lastActivity: { lt: threshold } },
      data: { status: CartStatus.ABANDONED },
    });

    this.logger.log(`[CRON 02h00] ${result.count} paniers passés en ABANDONED`);
  }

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
