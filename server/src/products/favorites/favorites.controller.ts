// ============================================================================
// FAVORITES CONTROLLER
// ============================================================================

import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { Public } from '@/common/decorators/public.decorator';
import * as currentUserInterface from '@/interfaces/current-user.interface';
import { FavoritesService } from './favorites.service';
import {
  AddFavoriteDto,
  SyncFavoritesDto,
  FavoriteQueryDto,
  FavoriteResponseDto,
  FavoritesListResponseDto,
  SyncFavoritesResultDto,
  FavoriteCountDto,
} from './dto/favorite.dto';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@ApiTags('Favorites')
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  // ==================== ROUTES AUTHENTIFIÉES ====================

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Récupérer tous les favoris de l'utilisateur connecté",
  })
  @ApiResponse({ status: 200, type: FavoritesListResponseDto })
  async getUserFavorites(
    @CurrentUser() user: currentUserInterface.CurrentUser,
    @Query() query: FavoriteQueryDto,
  ): Promise<FavoritesListResponseDto> {
    return this.favoritesService.getFavorites(
      user.id,
      undefined,
      query.page,
      query.limit,
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Ajouter un produit aux favoris (authentifié)' })
  @ApiResponse({ status: 201, type: FavoriteResponseDto })
  @ApiResponse({ status: 409, description: 'Produit déjà dans les favoris' })
  async addFavorite(
    @CurrentUser() user: currentUserInterface.CurrentUser,
    @Body() dto: AddFavoriteDto,
  ): Promise<FavoriteResponseDto> {
    return this.favoritesService.addFavorite(dto.productId, user.id);
  }

  @Delete(':productId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprimer un produit des favoris (authentifié)' })
  @ApiResponse({ status: 204, description: 'Favori supprimé' })
  @ApiResponse({ status: 404, description: 'Favori non trouvé' })
  async removeFavorite(
    @CurrentUser() user: currentUserInterface.CurrentUser,
    @Param('productId') productId: string,
  ): Promise<void> {
    await this.favoritesService.removeFavorite(productId, user.id);
  }

  @Get('check/:productId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vérifier si un produit est dans les favoris' })
  @ApiResponse({ status: 200, type: Boolean })
  async checkFavorite(
    @CurrentUser() user: currentUserInterface.CurrentUser,
    @Param('productId') productId: string,
  ): Promise<{ isFavorite: boolean }> {
    const isFavorite = await this.favoritesService.isFavorite(
      productId,
      user.id,
    );
    return { isFavorite };
  }

  @Get('count')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Compter les favoris de l'utilisateur" })
  @ApiResponse({ status: 200, type: FavoriteCountDto })
  async countFavorites(
    @CurrentUser() user: currentUserInterface.CurrentUser,
  ): Promise<FavoriteCountDto> {
    const count = await this.favoritesService.countFavorites(user.id);
    return { count };
  }

  @Post('sync')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, type: SyncFavoritesResultDto })
  async syncFavorites(
    @CurrentUser() user: currentUserInterface.CurrentUser,
    @Body() dto: SyncFavoritesDto,
  ): Promise<SyncFavoritesResultDto> {
    // On retourne directement le résultat du service qui contient maintenant les 4 champs
    return this.favoritesService.syncFavorites(user.id, dto.favoriteIds);
  }
  // ==================== ROUTES ANONYMES (avec sessionId) ====================

  @Public()
  @Get('anonymous')
  @ApiHeader({ name: 'x-session-id', required: true })
  @ApiOperation({ summary: "Récupérer les favoris d'une session anonyme" })
  @ApiResponse({ status: 200, type: FavoritesListResponseDto })
  async getAnonymousFavorites(
    @Headers('x-session-id') sessionId: string,
    @Query() query: FavoriteQueryDto,
  ): Promise<FavoritesListResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.favoritesService.getFavorites(
      undefined,
      sessionId,
      query.page,
      query.limit,
    );
  }

  @Public()
  @Post('anonymous')
  @HttpCode(HttpStatus.CREATED)
  @ApiHeader({ name: 'x-session-id', required: true })
  @ApiOperation({ summary: 'Ajouter un produit aux favoris (anonyme)' })
  @ApiResponse({ status: 201, type: FavoriteResponseDto })
  async addAnonymousFavorite(
    @Headers('x-session-id') sessionId: string,
    @Body() dto: AddFavoriteDto,
  ): Promise<FavoriteResponseDto> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    return this.favoritesService.addFavorite(
      dto.productId,
      undefined,
      sessionId,
    );
  }

  @Public()
  @Delete('anonymous/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiHeader({ name: 'x-session-id', required: true })
  @ApiOperation({ summary: 'Supprimer un produit des favoris (anonyme)' })
  @ApiResponse({ status: 204, description: 'Favori supprimé' })
  async removeAnonymousFavorite(
    @Headers('x-session-id') sessionId: string,
    @Param('productId') productId: string,
  ): Promise<void> {
    if (!sessionId) {
      throw new BadRequestException('x-session-id header requis');
    }
    await this.favoritesService.removeFavorite(productId, undefined, sessionId);
  }

  @Public()
  @Get('anonymous/check/:productId')
  @ApiHeader({ name: 'x-session-id', required: true })
  @ApiOperation({
    summary: 'Vérifier si un produit est dans les favoris (anonyme)',
  })
  @ApiResponse({ status: 200, type: Boolean })
  async checkAnonymousFavorite(
    @Headers('x-session-id') sessionId: string,
    @Param('productId') productId: string,
  ): Promise<{ isFavorite: boolean }> {
    if (!sessionId) {
      return { isFavorite: false };
    }
    const isFavorite = await this.favoritesService.isFavorite(
      productId,
      undefined,
      sessionId,
    );
    return { isFavorite };
  }

  @Public()
  @Get('anonymous/count')
  @ApiHeader({ name: 'x-session-id', required: true })
  @ApiOperation({ summary: "Compter les favoris d'une session anonyme" })
  @ApiResponse({ status: 200, type: FavoriteCountDto })
  async countAnonymousFavorites(
    @Headers('x-session-id') sessionId: string,
  ): Promise<FavoriteCountDto> {
    if (!sessionId) {
      return { count: 0 };
    }
    const count = await this.favoritesService.countFavorites(
      undefined,
      sessionId,
    );
    return { count };
  }

  // ==================== ROUTE DE FUSION (post-login) ====================
  @Post('merge/:sessionId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, type: SyncFavoritesResultDto })
  async mergeSessionFavorites(
    @CurrentUser() user: currentUserInterface.CurrentUser,
    @Param('sessionId') sessionId: string,
  ): Promise<SyncFavoritesResultDto> {
    // APPEL CORRIGÉ : (userId, sessionId) et retour direct
    const result = await this.favoritesService.mergeSessionFavorites(
      user.id,
      sessionId,
    );

    // Ne reconstruisez pas l'objet manuellement sauf si vous mettez tous les champs :
    return {
      merged: result.merged,
      added: result.added,
      removed: result.removed,
      total: result.total,
    };
  }
}
