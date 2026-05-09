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
  // Ces routes sont accessibles sans authentification JWT.
  // Nécessitent un header x-session-id pour identifier le panier de session.
  // ==========================================================================

  @Public()
  @Get('anonymous')
  @ApiOperation({
    summary: 'Récupérer le panier anonyme par sessionId',
    description:
      'Accessible sans authentification. Utilise x-session-id pour identifier le panier de session.',
  })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session (UUID généré côté client)',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Panier anonyme récupéré avec succès',
    type: CartResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Session ID manquant',
  })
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
  @ApiOperation({
    summary: 'Ajouter un produit au panier anonyme',
    description:
      'Accessible sans authentification. Utilise x-session-id pour identifier le panier de session.',
  })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session (UUID généré côté client)',
    required: true,
  })
  @ApiHeader({
    name: 'idempotency-key',
    description: 'Clé d\'idempotence (UUID) pour éviter les doublons',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Produit ajouté au panier anonyme',
    type: CartResponseDto,
  })
  @ApiResponse({
    status: 400,
    description:
      'Stock insuffisant, produit non disponible, ou sessionId manquant',
  })
  @ApiResponse({ status: 404, description: 'Produit non trouvé' })
  async addToAnonymousCart(
    @Headers('x-session-id') sessionId: string,
    @Body() dto: AddToCartDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.idempotencyService.execute(
      'add-to-anonymous-cart',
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
  @ApiResponse({
    status: 200,
    description: 'Quantité mise à jour',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Stock insuffisant' })
  @ApiResponse({ status: 404, description: 'Article non trouvé' })
  async updateAnonymousCartItem(
    @Param('id') itemId: string,
    @Headers('x-session-id') sessionId: string,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.cartService.updateAnonymousCartItem(sessionId, itemId, dto);
  }

  @Public()
  @Delete('anonymous/item/:id')
  @ApiOperation({
    summary: 'Supprimer un article du panier anonyme',
  })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Article supprimé',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Article non trouvé' })
  async removeFromAnonymousCart(
    @Param('id') itemId: string,
    @Headers('x-session-id') sessionId: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.cartService.removeFromAnonymousCart(sessionId, itemId);
  }

  @Public()
  @Delete('anonymous/clear')
  @ApiOperation({
    summary: 'Vider le panier anonyme',
  })
  @ApiHeader({
    name: 'x-session-id',
    description: 'Identifiant unique de session',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Panier anonyme vidé',
    type: CartResponseDto,
  })
  async clearAnonymousCart(
    @Headers('x-session-id') sessionId: string,
  ): Promise<CartResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.cartService.clearAnonymousCart(sessionId);
  }

  // ==========================================================================
  // SECTION 2: ROUTES AUTHENTIFIÉES (CLIENT)
  // ==========================================================================
  // Ces routes nécessitent une authentification JWT valide.
  // L'utilisateur est identifié via son token (CurrentUser).
  // ==========================================================================

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Récupérer le panier de l'utilisateur authentifié" })
  @ApiResponse({
    status: 200,
    description: 'Panier récupéré avec succès',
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
    description: 'Clé d\'idempotence (UUID) pour éviter les doublons',
    required: true,
  })
  @ApiOperation({ summary: 'Ajouter un produit au panier authentifié' })
  @ApiResponse({
    status: 200,
    description: 'Produit ajouté au panier',
    type: CartResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Stock insuffisant ou produit non disponible',
  })
  @ApiResponse({ status: 404, description: 'Produit non trouvé' })
  async addToCart(
    @Body() dto: AddToCartDto,
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CartResponseDto> {
    return this.idempotencyService.execute(
      'add-to-cart',
      idempotencyKey,
      () => this.cartService.addToCart(user.id, dto),
    );
  }

  @Patch('item/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Mettre à jour la quantité d'un article" })
  @ApiResponse({
    status: 200,
    description: 'Quantité mise à jour',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Stock insuffisant' })
  @ApiResponse({ status: 404, description: 'Article non trouvé' })
  async updateCartItem(
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @CurrentUser() user: { id: string },
  ): Promise<CartResponseDto> {
    return this.cartService.updateCartItem(user.id, itemId, dto);
  }

  @Delete('item/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Supprimer un article du panier' })
  @ApiResponse({
    status: 200,
    description: 'Article supprimé',
    type: CartResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Article non trouvé' })
  async removeFromCart(
    @Param('id') itemId: string,
    @CurrentUser() user: { id: string },
  ): Promise<CartResponseDto> {
    return this.cartService.removeFromCart(user.id, itemId);
  }

  @Delete('clear')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vider le panier' })
  @ApiResponse({
    status: 200,
    description: 'Panier vidé',
    type: CartResponseDto,
  })
  async clearCart(
    @CurrentUser() user: { id: string },
  ): Promise<CartResponseDto> {
    return this.cartService.clearCart(user.id);
  }

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'idempotency-key',
    description: 'Clé d\'idempotence (UUID) pour éviter les doublons de commande',
    required: true,
  })
  @ApiOperation({ summary: 'Convertir le panier en commande' })
  @ApiResponse({ status: 201, description: 'Commande créée avec succès' })
  @ApiResponse({ status: 400, description: 'Panier vide ou stock insuffisant' })
  async convertToOrder(
    @CurrentUser() user: { id: string },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ orderId: string; orderNumber: string }> {
    return this.idempotencyService.execute(
      'checkout',
      idempotencyKey,
      () => this.cartService.convertToOrder(user.id),
    );
  }

  // ==========================================================================
  // SECTION 3: ROUTE DE FUSION (POST-LOGIN)
  // ==========================================================================
  // Cette route est appelée automatiquement après une connexion réussie
  // pour fusionner le panier anonyme (sessionId) avec le panier authentifié.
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
    description: 'Clé d\'idempotence (UUID) pour éviter les doubles fusions',
    required: true,
  })
  @ApiOperation({
    summary:
      'Fusionner le panier anonyme avec le panier authentifié (post-login)',
    description:
      'Appelé automatiquement après connexion. Fusionne le panier de session avec le panier utilisateur.',
  })
  @ApiResponse({
    status: 200,
    description: 'Fusion réussie',
  })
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
      'merge-carts',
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
  @ApiOperation({
    summary: 'Revalider tous les articles du panier avant checkout',
    description:
      'Met à jour les flags isUnavailable, priceChanged, stockChanged pour chaque article.',
  })
  @ApiResponse({
    status: 200,
    description: 'Articles revalidés avec succès',
    type: CartResponseDto,
  })
  async revalidateCart(
    @CurrentUser() user: { id: string },
  ): Promise<CartResponseDto> {
    return this.cartService.revalidateCartItems(user.id);
  }
}