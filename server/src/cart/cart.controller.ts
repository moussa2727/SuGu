import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartResponseDto } from './dto/cart-response.dto';

@ApiTags('Cart')
@Controller('cart')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: "Récupérer le panier de l'utilisateur" })
  @ApiResponse({
    status: 200,
    description: 'Panier récupéré avec succès',
    type: CartResponseDto,
  })
  async getCart(@CurrentUser() user: { id: string }): Promise<CartResponseDto> {
    return this.cartService.getOrCreateCart(user.id);
  }

  @Post('add')
  @ApiOperation({ summary: 'Ajouter un produit au panier' })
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
  ): Promise<CartResponseDto> {
    return this.cartService.addToCart(user.id, dto);
  }

  @Patch('item/:id')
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
  @ApiOperation({ summary: 'Convertir le panier en commande' })
  @ApiResponse({ status: 201, description: 'Commande créée avec succès' })
  @ApiResponse({ status: 400, description: 'Panier vide ou stock insuffisant' })
  async convertToOrder(
    @CurrentUser() user: { id: string },
  ): Promise<{ orderId: string; orderNumber: string }> {
    return this.cartService.convertToOrder(user.id);
  }
}
