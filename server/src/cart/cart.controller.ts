import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Headers,
  UseGuards,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { IdempotencyService } from '@/common/services/idempotency.service';
import { CartService } from './cart.service';
import { AddToCartDto, UpdateCartItemDto, CartResponseDto } from './dto';

@ApiTags('Cart')
@Controller('cart')
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ==========================================================================
  // SECTION 1: ROUTES PUBLIQUES (PANIER ANONYME)
  // ==========================================================================

  @Public()
  @Get('anonymous')
  @ApiOperation({
    summary: 'Récupérer le panier anonyme par sessionId',
  })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session (UUID généré côté client)',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Panier anonyme récupéré',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Session ID manquant' })
  async getAnonymousCart(
    @Headers('x-session-id') sessionId: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.cartService.getAnonymousCart(sessionId);
  }

  @Public()
  @Post('anonymous/add')
  @ApiOperation({ summary: 'Ajouter un produit au panier anonyme' })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session (UUID généré côté client)',
    required: true,
  })
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Produit ajouté',
    type: CartResponseDto,
  })
  async addToAnonymousCart(
    @Headers('x-session-id') sessionId: string,
    @Body() dto: AddToCartDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.idempotencyService.execute(
      `add-to-anonymous-cart:${sessionId}:${dto.productId}:${dto.quantity}`,
      idempotencyKey,
      () => this.cartService.addToAnonymousCart(sessionId, dto),
    );
  }

  @Public()
  @Patch('anonymous/item/:id')
  @ApiOperation({
    summary: "Mettre à jour la quantité d'un article dans le panier anonyme",
  })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session',
    required: true,
  })
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Quantité mise à jour',
    type: CartResponseDto,
  })
  async updateAnonymousCartItem(
    @Param('id') itemId: string,
    @Headers('x-session-id') sessionId: string,
    @Body() dto: UpdateCartItemDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.idempotencyService.execute(
      `update-anonymous-cart-item:${sessionId}:${itemId}:${dto.quantity}`,
      idempotencyKey,
      () => this.cartService.updateAnonymousCartItem(sessionId, itemId, dto),
    );
  }

  @Public()
  @Delete('anonymous/item/:id')
  @ApiOperation({ summary: 'Supprimer un article du panier anonyme' })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session',
    required: true,
  })
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Article supprimé',
    type: CartResponseDto,
  })
  async removeFromAnonymousCart(
    @Param('id') itemId: string,
    @Headers('x-session-id') sessionId: string,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.idempotencyService.execute(
      `remove-anonymous-cart-item:${sessionId}:${itemId}`,
      idempotencyKey,
      () => this.cartService.removeFromAnonymousCart(sessionId, itemId),
    );
  }

  @Public()
  @Delete('anonymous/clear')
  @ApiOperation({ summary: 'Vider le panier anonyme' })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session',
    required: true,
  })
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Panier anonyme vidé',
    type: CartResponseDto,
  })
  async clearAnonymousCart(
    @Headers('x-session-id') sessionId: string,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.idempotencyService.execute(
      `clear-anonymous-cart:${sessionId}`,
      idempotencyKey,
      () => this.cartService.clearAnonymousCart(sessionId),
    );
  }

  // ==========================================================================
  // SECTION 2: ROUTES AUTHENTIFIÉES (CLIENT)
  // ==========================================================================

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Récupérer le panier de l'utilisateur authentifié" })
  @ApiResponse({
    status: 200,
    description: 'Panier récupéré',
    type: CartResponseDto,
  })
  async getCart(@CurrentUser() user: { id: string }): Promise<CartResponseDto> {
    return this.cartService.getOrCreateCart(user.id);
  }

  @Post('add')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Ajouter un produit au panier authentifié' })
  @ApiResponse({
    status: 200,
    description: 'Produit ajouté',
    type: CartResponseDto,
  })
  async addToCart(
    @Body() dto: AddToCartDto,
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    return this.idempotencyService.execute(
      `add-to-cart:${user.id}:${dto.productId}:${dto.quantity}`,
      idempotencyKey,
      () => this.cartService.addToCart(user.id, dto),
    );
  }

  @Patch('item/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: "Mettre à jour la quantité d'un article" })
  @ApiResponse({
    status: 200,
    description: 'Quantité mise à jour',
    type: CartResponseDto,
  })
  async updateCartItem(
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    return this.idempotencyService.execute(
      `update-cart-item:${user.id}:${itemId}:${dto.quantity}`,
      idempotencyKey,
      () => this.cartService.updateCartItem(user.id, itemId, dto),
    );
  }

  @Delete('item/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Supprimer un article du panier' })
  @ApiResponse({
    status: 200,
    description: 'Article supprimé',
    type: CartResponseDto,
  })
  async removeFromCart(
    @Param('id') itemId: string,
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    return this.idempotencyService.execute(
      `remove-cart-item:${user.id}:${itemId}`,
      idempotencyKey,
      () => this.cartService.removeFromCart(user.id, itemId),
    );
  }

  @Delete('clear')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Vider le panier' })
  @ApiResponse({
    status: 200,
    description: 'Panier vidé',
    type: CartResponseDto,
  })
  async clearCart(
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    return this.idempotencyService.execute(
      `clear-cart:${user.id}`,
      idempotencyKey,
      () => this.cartService.clearCart(user.id),
    );
  }

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les doublons de commande",
    required: true,
  })
  @ApiOperation({ summary: 'Convertir le panier en commande' })
  @ApiResponse({ status: 201, description: 'Commande créée' })
  async convertToOrder(
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ orderId: string; orderNumber: string }> {
    return this.idempotencyService.execute(
      `checkout:${user.id}`,
      idempotencyKey,
      () => this.cartService.convertToOrder(user.id),
    );
  }

  // ==========================================================================
  // SECTION 3: ROUTE DE FUSION (POST-LOGIN)
  // ==========================================================================

  @Post('merge')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'x-session-id',
    description: 'Session ID du panier anonyme à fusionner',
    required: true,
  })
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doubles fusions",
    required: true,
  })
  @ApiOperation({
    summary: 'Fusionner le panier anonyme avec le panier authentifié',
  })
  @ApiResponse({ status: 200, description: 'Fusion réussie' })
  async mergeCarts(
    @Headers('x-session-id') sessionId: string,
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ cart: CartResponseDto; mergedCount: number }> {
    if (!sessionId) {
      throw new BadRequestException(
        'x-session-id header requis pour la fusion',
      );
    }
    return this.idempotencyService.execute(
      `merge-carts:${user.id}:${sessionId}`,
      idempotencyKey,
      () => this.cartService.mergeCarts(sessionId, user.id),
    );
  }

  // ==========================================================================
  // SECTION 4: ROUTE DE REVALIDATION (PRÉ-CHECKOUT)
  // ==========================================================================

  @Post('revalidate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({
    summary: 'Revalider tous les articles du panier avant checkout',
  })
  @ApiResponse({
    status: 200,
    description: 'Articles revalidés',
    type: CartResponseDto,
  })
  async revalidateCart(
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    return this.idempotencyService.execute(
      `revalidate-cart:${user.id}`,
      idempotencyKey,
      () => this.cartService.revalidateCartItems(user.id),
    );
  }
}
