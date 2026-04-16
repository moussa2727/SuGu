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
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto, ModerateReviewDto } from './dto/update-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import {
  ReviewResponseDto,
  ReviewListResponseDto,
  ProductRatingSummaryDto,
} from './dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Reviews')
@Controller('reviews')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiOperation({ summary: 'Créer un avis' })
  async create(
    @Body() createDto: CreateReviewDto,
    @Request() req: { user: { id: string } },
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.create(createDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Liste des avis' })
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async findAll(
    @Query() query: ReviewQueryDto,
  ): Promise<ReviewListResponseDto> {
    return this.reviewsService.findAll(query);
  }

  @Get('my-reviews')
  @ApiOperation({ summary: 'Mes avis' })
  async findMyReviews(
    @Query() query: ReviewQueryDto,
    @Request() req: { user: { id: string } },
  ): Promise<ReviewListResponseDto> {
    return this.reviewsService.findAll({ ...query, userId: req.user.id });
  }

  @Get('product/:productId')
  @Public()
  @ApiOperation({ summary: "Avis d'un produit (public)" })
  async findByProduct(
    @Param('productId') productId: string,
  ): Promise<ReviewResponseDto[]> {
    return this.reviewsService.findByProduct(productId);
  }

  @Get('product/:productId/rating')
  @Public()
  @ApiOperation({ summary: "Résumé des notes d'un produit (public)" })
  async getProductRating(
    @Param('productId') productId: string,
  ): Promise<ProductRatingSummaryDto> {
    return this.reviewsService.getProductRatingSummary(productId);
  }

  @Get('product/:productId/has-reviewed')
  @ApiOperation({ summary: "Vérifier si j'ai déjà évalué ce produit" })
  async hasReviewed(
    @Param('productId') productId: string,
    @Request() req: { user: { id: string } },
  ): Promise<{ hasReviewed: boolean; reviewId?: string }> {
    return this.reviewsService.hasReviewed(req.user.id, productId);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détail d'un avis" })
  async findOne(@Param('id') id: string): Promise<ReviewResponseDto> {
    return this.reviewsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Mettre à jour un avis' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateReviewDto,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.update(
      id,
      updateDto,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id/moderate')
  @ApiOperation({ summary: 'Modérer un avis (ADMIN)' })
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async moderate(
    @Param('id') id: string,
    @Body() moderateDto: ModerateReviewDto,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.moderate(id, moderateDto);
  }

  @Post(':id/like')
  @Public()
  @ApiOperation({ summary: 'Aimer un avis' })
  async like(@Param('id') id: string): Promise<ReviewResponseDto> {
    return this.reviewsService.likeReview(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer un avis' })
  async remove(
    @Param('id') id: string,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<{ message: string }> {
    await this.reviewsService.remove(id, req.user.id, req.user.role);
    return { message: 'Avis supprimé avec succès' };
  }
}
