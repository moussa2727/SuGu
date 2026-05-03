import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import {
  CreateReviewDto,
  ReviewResponseDto,
  ReviewListResponseDto,
  ProductRatingSummaryDto,
  ModerateReviewDto,
  ReviewQueryDto,
  UpdateReviewDto,
} from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import type { CurrentUser as CurrentUserType } from '@/interfaces/current-user.interface';

// ============================================================================
// REVIEWS CONTROLLER
//
// Routes et accès :
//
// PUBLIC (aucune auth) :
//   GET /reviews/product/:productId          → avis visibles du produit
//   GET /reviews/product/:productId/rating   → résumé notes du produit
//
// CLIENT authentifié :
//   POST /reviews                            → créer un avis
//   GET  /reviews/my-reviews                 → ses propres avis (y compris masqués)
//   GET  /reviews/product/:productId/has-reviewed
//   GET  /reviews/:id                        → détail d'un avis
//   PATCH /reviews/:id                       → modifier son propre avis
//   DELETE /reviews/:id                      → supprimer son propre avis
//   POST /reviews/:id/like                   → toggle like (pas son propre avis)
//
// MANAGER authentifié :
//   GET /reviews/product/:productId/manager  → avis de ses propres produits uniquement
//   (lecture seule — aucune autre action autorisée)
//
// ADMIN :
//   GET  /reviews                            → tous les avis y compris masqués
//   PATCH /reviews/:id/moderate              → masquer/vérifier un avis
//   PATCH /reviews/:id                       → modifier n'importe quel avis
//   DELETE /reviews/:id                      → supprimer n'importe quel avis
// ============================================================================

@ApiTags('Reviews')
@Controller('reviews')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // ==========================================================================
  // ROUTES PUBLIQUES
  // ==========================================================================

  @Public()
  @Get('product/:productId')
  @ApiOperation({ summary: "Avis visibles d'un produit — PUBLIC" })
  async findByProduct(
    @Param('productId') productId: string,
  ): Promise<ReviewResponseDto[]> {
    return this.reviewsService.findByProduct(productId);
  }

  @Public()
  @Get('product/:productId/rating')
  @ApiOperation({ summary: "Résumé des notes d'un produit — PUBLIC" })
  async getProductRating(
    @Param('productId') productId: string,
  ): Promise<ProductRatingSummaryDto> {
    return this.reviewsService.getProductRatingSummary(productId);
  }

  // ==========================================================================
  // ROUTES ADMIN — doivent être AVANT :id pour éviter les conflits de routing
  // ==========================================================================

  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Tous les avis y compris masqués — ADMIN' })
  async findAll(
    @Query() query: ReviewQueryDto,
  ): Promise<ReviewListResponseDto> {
    return this.reviewsService.findAll(query);
  }

  @Patch(':id/moderate')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Modérer un avis (masquer/vérifier) — ADMIN' })
  async moderate(
    @Param('id') id: string,
    @Body() moderateDto: ModerateReviewDto,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.moderate(id, moderateDto);
  }

  // ==========================================================================
  // ROUTES MANAGER — lecture seule sur ses propres produits
  // ==========================================================================

  @Get('product/:productId/manager')
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: "Avis d'un produit — MANAGER (ses produits uniquement)",
  })
  async findByProductForManager(
    @Param('productId') productId: string,
    @CurrentUser() user: CurrentUserType & { managerProfileId: string },
  ): Promise<ReviewResponseDto[]> {
    return this.reviewsService.findByProductForManager(
      productId,
      user.managerProfileId,
    );
  }

  // ==========================================================================
  // ROUTES CLIENT — authentifié
  // ==========================================================================

  @Post()
  @Roles(UserRole.CLIENT)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Créer un avis — CLIENT uniquement' })
  async create(
    @Body() createDto: CreateReviewDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.create(createDto, user.id, user.role);
  }

  @Get('my-reviews')
  @ApiOperation({ summary: 'Mes avis (y compris masqués) — CLIENT' })
  async findMyReviews(
    @Query() query: ReviewQueryDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<ReviewListResponseDto> {
    return this.reviewsService.findMyReviews(user.id, query);
  }

  @Get('product/:productId/has-reviewed')
  @ApiOperation({ summary: "Vérifier si j'ai déjà évalué ce produit" })
  async hasReviewed(
    @Param('productId') productId: string,
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ hasReviewed: boolean; reviewId?: string }> {
    return this.reviewsService.hasReviewed(user.id, productId);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détail d'un avis" })
  async findOne(@Param('id') id: string): Promise<ReviewResponseDto> {
    return this.reviewsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Modifier un avis — auteur (CLIENT) ou ADMIN uniquement',
  })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateReviewDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.update(id, updateDto, user.id, user.role);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Supprimer un avis — auteur (CLIENT) ou ADMIN uniquement',
  })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ message: string }> {
    await this.reviewsService.remove(id, user.id, user.role);
    return { message: 'Avis supprimé avec succès' };
  }

  @Post(':id/like')
  @ApiOperation({
    summary: 'Toggle like sur un avis — authentifié, pas son propre avis',
  })
  async toggleLike(
    @Param('id') reviewId: string,
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ liked: boolean; likeCount: number }> {
    return this.reviewsService.toggleLike(reviewId, user.id);
  }
}
