// favorites.controller.ts - Version Cookie corrigée
// ============================================================================
// FAVORITES CONTROLLER - Version Cookie
// ============================================================================

import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Res,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiCookieAuth,
} from '@nestjs/swagger';
import type { Response, Request } from 'express';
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
  @ApiCookieAuth()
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
    return this.favoritesService.syncFavorites(user.id, dto.favoriteIds);
  }

  // ==================== ROUTES ANONYMES (avec Cookie) ====================

  @Public()
  @Get('anonymous')
  @ApiOperation({
    summary: "Récupérer les favoris d'une session anonyme (cookie)",
  })
  @ApiResponse({ status: 200, type: FavoritesListResponseDto })
  async getAnonymousFavorites(
    @Req() req: Request,
    @Query() query: FavoriteQueryDto,
  ): Promise<FavoritesListResponseDto> {
    const sessionId = req.cookies?.favorite_session;
    if (!sessionId) {
      return {
        data: [],
        total: 0,
        page: query.page || 1,
        limit: query.limit || 50,
        totalPages: 0,
      };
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
  @ApiOperation({
    summary: 'Ajouter un produit aux favoris (anonyme avec cookie)',
  })
  @ApiResponse({ status: 201, type: FavoriteResponseDto })
  async addAnonymousFavorite(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() dto: AddFavoriteDto,
  ): Promise<FavoriteResponseDto> {
    let sessionId = req.cookies?.favorite_session;

    if (!sessionId) {
      sessionId = this.favoritesService.generateSessionId();
      const cookie = this.favoritesService.getCookieOptions();
      res.cookie(cookie.name, sessionId, cookie.options);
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
  @ApiOperation({
    summary: 'Supprimer un produit des favoris (anonyme avec cookie)',
  })
  @ApiResponse({ status: 204, description: 'Favori supprimé' })
  async removeAnonymousFavorite(
    @Req() req: Request,
    @Param('productId') productId: string,
  ): Promise<void> {
    const sessionId = req.cookies?.favorite_session;
    if (!sessionId) return;
    await this.favoritesService.removeFavorite(productId, undefined, sessionId);
  }

  @Public()
  @Get('anonymous/check/:productId')
  @ApiOperation({ summary: 'Vérifier un favori (anonyme avec cookie)' })
  @ApiResponse({ status: 200, type: Boolean })
  async checkAnonymousFavorite(
    @Req() req: Request,
    @Param('productId') productId: string,
  ): Promise<{ isFavorite: boolean }> {
    const sessionId = req.cookies?.favorite_session;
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
  @ApiOperation({
    summary: "Compter les favoris d'une session anonyme (cookie)",
  })
  @ApiResponse({ status: 200, type: FavoriteCountDto })
  async countAnonymousFavorites(
    @Req() req: Request,
  ): Promise<FavoriteCountDto> {
    const sessionId = req.cookies?.favorite_session;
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

  @Post('merge')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, type: SyncFavoritesResultDto })
  async mergeSessionFavorites(
    @CurrentUser() user: currentUserInterface.CurrentUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SyncFavoritesResultDto> {
    const sessionId = req.cookies?.favorite_session;

    if (!sessionId) {
      return {
        merged: 0,
        added: 0,
        removed: 0,
        total: await this.favoritesService.countFavorites(user.id),
      };
    }

    const result = await this.favoritesService.mergeSessionFavorites(
      user.id,
      sessionId,
    );

    // Supprimer le cookie de session après fusion
    res.clearCookie('favorite_session', { path: '/' });

    return result;
  }
}
