// ============================================================================
// ReviewsController
// ============================================================================

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import type { CurrentUserPayload } from '@/interfaces/current-user.interface';

import {
  CreateReviewDto,
  ModerateReviewDto,
  ReviewQueryDto,
  UpdateReviewDto,
} from './dto';
import { ReviewsService } from './reviews.service';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { ApiHeader } from '@nestjs/swagger';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ── POST /reviews ─────────────────────────────────────────────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENT')
  @Post()
  @ApiHeader({ name: 'idempotency-key', required: true })
  create(
    @Body() dto: CreateReviewDto,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `create-review:${user.id}:${dto.productId}`,
      idempotencyKey,
      () => this.reviewsService.create(dto, user),
    );
  }

  // ── GET /reviews (MANAGER/ADMIN filtered list) ────────────────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('MANAGER', 'ADMIN')
  @Get()
  findAll(
    @Query() query: ReviewQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.reviewsService.findAll(query, user);
  }

  // ── GET /reviews/my ───────────────────────────────────────────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENT')
  @Get('my')
  findMyReviews(
    @Query() query: ReviewQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.reviewsService.findMyReviews(query, user);
  }

  // ── GET /reviews/product/:productId (public) ──────────────────────────────────

  @Get('product/:productId')
  findByProduct(
    @Param('productId') productId: string,
    @Query() query: ReviewQueryDto,
  ) {
    return this.reviewsService.findByProduct(productId, query);
  }

  // ── GET /reviews/product/:productId/manager ───────────────────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('MANAGER')
  @Get('product/:productId/manager')
  findByProductForManager(
    @Param('productId') productId: string,
    @Query() query: ReviewQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.reviewsService.findByProductForManager(productId, query, user);
  }

  // ── GET /reviews/product/:productId/summary (public) ─────────────────────────

  @Get('product/:productId/summary')
  getProductRatingSummary(@Param('productId') productId: string) {
    return this.reviewsService.getProductRatingSummary(productId);
  }

  // ── GET /reviews/:id ──────────────────────────────────────────────────────────

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.reviewsService.findOne(id, user);
  }

  // ── GET /reviews/:id/has-reviewed ─────────────────────────────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENT')
  @Get(':id/has-reviewed')
  hasReviewed(
    @Param('id') productId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.reviewsService.hasReviewed(productId, user);
  }

  // ── PATCH /reviews/:id ────────────────────────────────────────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENT')
  @Patch(':id')
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateReviewDto,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `update-review:${id}:${JSON.stringify(dto)}`,
      idempotencyKey,
      () => this.reviewsService.update(id, dto, user),
    );
  }

  // ── PATCH /reviews/:id/moderate ───────────────────────────────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id/moderate')
  @ApiHeader({ name: 'idempotency-key', required: true })
  moderate(
    @Param('id') id: string,
    @Body() dto: ModerateReviewDto,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `moderate-review:${id}:${dto.isVisible}`,
      idempotencyKey,
      () => this.reviewsService.moderate(id, dto, user),
    );
  }

  // ── DELETE /reviews/:id ───────────────────────────────────────────────────────

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les suppressions multiples",
    required: true,
  })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `delete-review:${id}`,
      idempotencyKey,
      () => this.reviewsService.remove(id, user),
    );
  }

  // ── POST /reviews/:id/like ────────────────────────────────────────────────────

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post(':id/like')
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  toggleLike(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `like-review:${id}:${user.id}`,
      idempotencyKey,
      () => this.reviewsService.toggleLike(id, user),
    );
  }
}
