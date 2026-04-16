import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartResponseDto, CartItemResponseDto } from './dto/cart-response.dto';
import {
  OrderStatus,
  PaymentStatus,
  StockMovementType,
  Cart,
  CartItem,
} from '@prisma/client';
import { RedisService } from '../cache/redis.service';

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);
  private readonly CART_CACHE_TTL = 600; // 10 minutes
  private readonly CART_CACHE_PREFIX = 'cart:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
  ) {}

  // ============================================================================
  // CACHE HELPERS
  // ============================================================================

  private getCartCacheKey(userId: string): string {
    return `${this.CART_CACHE_PREFIX}${userId}`;
  }

  private async cacheCart(
    userId: string,
    cart: CartResponseDto,
  ): Promise<void> {
    await this.redisService.set(
      this.getCartCacheKey(userId),
      cart,
      this.CART_CACHE_TTL,
    );
    this.logger.log(`Cart cached for user ${userId}`);
  }

  private async getCartFromCache(
    userId: string,
  ): Promise<CartResponseDto | null> {
    const cached = await this.redisService.get<CartResponseDto>(
      this.getCartCacheKey(userId),
    );
    if (cached) {
      this.logger.log(`Cart retrieved from cache for user ${userId}`);
    }
    return cached;
  }

  private async invalidateCartCache(userId: string): Promise<void> {
    await this.redisService.del(this.getCartCacheKey(userId));
    this.logger.log(`Cart cache invalidated for user ${userId}`);
  }

  /**
   * Récupère ou crée le panier d'un utilisateur
   * Pattern Cache-Aside : Redis d'abord, puis DB
   */
  async getOrCreateCart(userId: string): Promise<CartResponseDto> {
    // 1. Vérifier le cache d'abord
    const cachedCart = await this.getCartFromCache(userId);
    if (cachedCart) {
      return cachedCart;
    }

    // 2. Charger depuis la DB si pas en cache
    let cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                photoUrl: true,
                images: {
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  photoUrl: true,
                  images: {
                    take: 1,
                    select: { url: true },
                  },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    }

    // 3. Transformer et mettre en cache
    const cartDto = this.toCartResponseDto(cart);
    await this.cacheCart(userId, cartDto);
    return cartDto;
  }

  /**
   * Ajoute un produit au panier
   * Pattern :
   * → lire cache produit
   * → vérifier stock
   * → mettre à jour CartItem en DB
   * → invalider cache cart:{userId}
   * → retourner le panier mis à jour
   */
  async addToCart(userId: string, dto: AddToCartDto): Promise<CartResponseDto> {
    const { productId, quantity } = dto;

    // 1. Vérifier le produit et le stock
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        price: true,
        photoUrl: true,
        isActive: true,
        isDeleted: true,
        isOutOfStock: true,
        stockQuantity: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    if (!product.isActive || product.isDeleted) {
      throw new BadRequestException("Ce produit n'est pas disponible");
    }

    if (product.isOutOfStock || product.stockQuantity < quantity) {
      throw new BadRequestException('Stock insuffisant');
    }

    // Récupérer ou créer le panier
    let cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId },
      });
    }

    // Vérifier si le produit est déjà dans le panier
    const existingItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (existingItem) {
      // Mettre à jour la quantité
      const newQuantity = existingItem.quantity + quantity;
      if (product.stockQuantity < newQuantity) {
        throw new BadRequestException(
          `Stock insuffisant. Maximum disponible: ${product.stockQuantity}`,
        );
      }

      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      // Créer un nouvel item
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
          unitPrice: product.price,
        },
      });
    }

    // 2. Invalider le cache du panier
    await this.invalidateCartCache(userId);

    // 3. Retourner le panier mis à jour (sera mis en cache)
    return this.getOrCreateCart(userId);
  }

  /**
   * Met à jour la quantité d'un item dans le panier
   */
  async updateCartItem(
    userId: string,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    const { quantity } = dto;

    // Vérifier que l'item existe et appartient au bon utilisateur
    const item = await this.prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cart: { userId },
      },
      include: { product: true },
    });

    if (!item) {
      throw new NotFoundException('Article non trouvé dans le panier');
    }

    // Vérifier le stock
    if (item.product.stockQuantity < quantity) {
      throw new BadRequestException(
        `Stock insuffisant. Maximum disponible: ${item.product.stockQuantity}`,
      );
    }

    // Mettre à jour la quantité
    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    // Invalider le cache et retourner le panier mis à jour
    await this.invalidateCartCache(userId);
    return this.getOrCreateCart(userId);
  }

  /**
   * Supprime un item du panier
   */
  async removeFromCart(
    userId: string,
    itemId: string,
  ): Promise<CartResponseDto> {
    // Vérifier que l'item existe et appartient au bon utilisateur
    const item = await this.prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cart: { userId },
      },
    });

    if (!item) {
      throw new NotFoundException('Article non trouvé dans le panier');
    }

    await this.prisma.cartItem.delete({
      where: { id: itemId },
    });

    // Invalider le cache et retourner le panier mis à jour
    await this.invalidateCartCache(userId);
    return this.getOrCreateCart(userId);
  }

  /**
   * Vide le panier
   */
  async clearCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (cart) {
      await this.prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    }

    // Invalider le cache et retourner le panier vidé
    await this.invalidateCartCache(userId);
    return this.getOrCreateCart(userId);
  }

  /**
   * Convertit le panier en commande (transaction)
   */
  async convertToOrder(
    userId: string,
  ): Promise<{ orderId: string; orderNumber: string }> {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Le panier est vide');
    }

    // Vérifier que tous les produits sont encore disponibles
    for (const item of cart.items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product || !product.isActive || product.isDeleted) {
        throw new BadRequestException(
          `Le produit "${item.product.name}" n'est plus disponible`,
        );
      }

      if (product.stockQuantity < item.quantity) {
        throw new BadRequestException(
          `Stock insuffisant pour "${product.name}". Maximum disponible: ${product.stockQuantity}`,
        );
      }
    }

    // Récupérer les infos client depuis l'utilisateur
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
      },
    });

    const clientName = user ? `${user.firstName} ${user.lastName}` : '';
    const clientPhone = user?.phone || '';
    const clientEmail = user?.email || '';

    // Créer la commande via une transaction
    const result = await this.prisma.$transaction(async (prisma) => {
      // 1. Créer la commande
      const totalAmount = cart.items.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0,
      );

      const orderNumber = await this.generateOrderNumber();

      const order = await prisma.order.create({
        data: {
          orderNumber,
          clientId: userId,
          clientName,
          clientPhone,
          clientEmail,
          totalAmount,
          paymentStatus: PaymentStatus.PENDING,
          orderStatus: OrderStatus.PENDING,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              subtotal: item.unitPrice * item.quantity,
            })),
          },
        },
      });

      // 2. Mettre à jour le stock des produits + créer StockMovements
      for (const item of cart.items) {
        const currentProduct = await prisma.product.findUnique({
          where: { id: item.productId },
        });

        if (currentProduct) {
          const oldStock = currentProduct.stockQuantity;
          const newStock = oldStock - item.quantity;

          // Mettre à jour le produit
          await prisma.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: { decrement: item.quantity },
              totalSold: { increment: item.quantity },
            },
          });

          // Créer le mouvement de stock
          await prisma.stockMovement.create({
            data: {
              product: { connect: { id: item.productId } },
              quantity: -item.quantity,
              oldStock,
              newStock,
              type: StockMovementType.ORDER,
              reason: `Commande ${orderNumber}`,
              reference: order.id,
              createdBy: userId,
            },
          });
        }
      }

      // 3. Vider le panier
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      // 4. Créer l'historique de commande
      await prisma.orderHistory.create({
        data: {
          orderId: order.id,
          status: OrderStatus.PENDING,
          description: 'Commande créée depuis le panier',
          changedBy: userId,
        },
      });

      return { orderId: order.id, orderNumber, totalAmount, items: cart.items };
    });

    // 5. Invalider le cache du panier
    await this.invalidateCartCache(userId);

    // 6. Envoyer l'email de confirmation via QueueService
    await this.queueService.addEmailJob({
      to: [clientEmail],
      subject: `Confirmation de commande #${result.orderNumber}`,
      html: `Votre commande #${result.orderNumber} a été confirmée. Montant: ${result.totalAmount} MAD`,
      metadata: {
        type: 'ORDER_CONFIRMATION',
        source: 'cart',
        jobId: result.orderId,
      },
    });

    this.logger.log(
      `Order ${result.orderNumber} created from cart for user ${userId}`,
    );

    return { orderId: result.orderId, orderNumber: result.orderNumber };
  }

  /**
   * Génère un numéro de commande unique
   */
  private async generateOrderNumber(): Promise<string> {
    const date = new Date();
    const prefix = 'CMD';
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');

    // Compter les commandes du jour
    const startOfDay = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    );
    const count = await this.prisma.order.count({
      where: { createdAt: { gte: startOfDay } },
    });

    const sequence = (count + 1).toString().padStart(4, '0');
    return `${prefix}${year}${month}${day}-${sequence}`;
  }

  /**
   * Transforme un panier Prisma en DTO de réponse
   */
  private toCartResponseDto(
    cart: Cart & {
      items: (CartItem & {
        product: {
          id: string;
          name: string;
          photoUrl: string;
          images: { url: string }[];
        };
      })[];
    },
  ): CartResponseDto {
    const items: CartItemResponseDto[] = cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product?.name || 'Produit inconnu',
      productImage: item.product?.photoUrl || null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.unitPrice * item.quantity,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);

    return {
      id: cart.id,
      userId: cart.userId,
      items,
      totalItems,
      totalAmount,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
    };
  }
}
