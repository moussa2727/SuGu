import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiHeader,
} from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { IdempotencyService } from '@/common/services/idempotency.service';
import { Category, UserRole } from '@prisma/client';

// ============================================================================
// ORDRE DES ROUTES — CRITIQUE
// Les routes statiques DOIVENT être déclarées avant les routes dynamiques (:id)
// sinon Express route 'all', 'slug', etc. comme des identifiants.
//
// Ordre appliqué :
//   1. Routes statiques publiques  : GET /categories, GET /categories/tree
//   2. Routes statiques manager    : GET /categories/all, GET /categories/all/tree
//   3. Routes statiques admin      : POST /categories/reorder/bulk
//   4. Routes dynamiques publiques : GET /categories/slug/:slug, GET /categories/:id/subtree, GET /categories/:id
//   5. Routes dynamiques admin     : POST /categories, PUT /categories/:id, PUT /categories/:id/reorder, DELETE /categories/:id
// ============================================================================

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ==================== ROUTES STATIQUES PUBLIQUES (CLIENT) ====================

  @Get()
  @Public()
  @ApiOperation({ summary: 'Liste toutes les catégories actives (public)' })
  @ApiResponse({ status: 200, description: 'Liste des catégories actives' })
  async findAll(): Promise<Category[]> {
    return this.categoriesService.findAll();
  }

  @Get('tree')
  @Public()
  @ApiOperation({
    summary: "Récupérer l'arborescence des catégories actives (public)",
  })
  @ApiResponse({ status: 200, description: 'Arbre des catégories actives' })
  async getTree(): Promise<Category[]> {
    return this.categoriesService.getTree();
  }

  // ==================== ROUTES STATIQUES MANAGER ====================
  // Déclarées AVANT :id pour éviter le conflit de routing

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Liste toutes les catégories (y compris inactives) pour managers',
  })
  @ApiResponse({ status: 200, description: 'Liste complète des catégories' })
  async findAllForManager(): Promise<Category[]> {
    return this.categoriesService.findAllForManager();
  }

  @Get('all/tree')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary:
      "Récupérer l'arborescence complète (y compris catégories inactives)",
  })
  @ApiResponse({ status: 200, description: 'Arbre complet des catégories' })
  async getFullTree(): Promise<Category[]> {
    return this.categoriesService.getFullTree();
  }

  // ==================== ROUTES STATIQUES ADMIN — BULK ====================
  // Déclaré AVANT :id pour éviter que 'reorder' soit capturé comme un id

  @Post('reorder/bulk')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({
    summary: 'Réordonner plusieurs catégories (ADMIN uniquement)',
  })
  @ApiResponse({ status: 200, description: 'Ordre mis à jour' })
  async reorderBulk(
    @Body('orders') orders: { id: string; sortOrder: number }[],
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ success: boolean }> {
    // Créer une clé unique basée sur les orders
    const ordersKey = orders
      .map((o) => `${o.id}:${o.sortOrder}`)
      .sort()
      .join('|');

    await this.idempotencyService.execute(
      `reorder-categories-bulk:${ordersKey}`,
      idempotencyKey,
      () => this.categoriesService.reorder(orders),
    );
    return { success: true };
  }

  // ==================== ROUTES DYNAMIQUES PUBLIQUES ====================
  // slug/:slug avant :id pour éviter que 'slug' soit capturé comme un id

  @Get('slug/:slug')
  @Public()
  @ApiOperation({ summary: 'Récupérer une catégorie par slug (public)' })
  @ApiResponse({ status: 200, description: 'Catégorie trouvée' })
  async findBySlug(@Param('slug') slug: string): Promise<Category> {
    return this.categoriesService.findBySlugPublic(slug);
  }

  @Get(':id/subtree')
  @Public()
  @ApiOperation({ summary: "Récupérer le sous-arbre d'une catégorie (public)" })
  @ApiResponse({ status: 200, description: 'Sous-arbre de la catégorie' })
  async getSubtree(@Param('id') id: string): Promise<Category> {
    return this.categoriesService.getSubtree(id);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Récupérer une catégorie par ID (public)' })
  @ApiResponse({ status: 200, description: 'Catégorie trouvée' })
  async findOne(@Param('id') id: string): Promise<Category> {
    return this.categoriesService.findOnePublic(id);
  }

  // ==================== ROUTES DYNAMIQUES ADMIN (CRUD complet) ====================

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Créer une catégorie (ADMIN uniquement)' })
  @ApiResponse({ status: 201, description: 'Catégorie créée' })
  async create(
    @Body() createDto: CreateCategoryDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<Category> {
    return this.idempotencyService.execute(
      `create-category:${createDto.slug || createDto.name}`,
      idempotencyKey,
      () => this.categoriesService.create(createDto),
    );
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Mettre à jour une catégorie (ADMIN uniquement)' })
  @ApiResponse({ status: 200, description: 'Catégorie mise à jour' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateCategoryDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<Category> {
    return this.idempotencyService.execute(
      `update-category:${id}:${JSON.stringify(updateDto)}`,
      idempotencyKey,
      () => this.categoriesService.update(id, updateDto),
    );
  }

  @Put(':id/reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Réordonner une catégorie (ADMIN uniquement)' })
  @ApiResponse({ status: 200, description: 'Ordre mis à jour' })
  async reorder(
    @Param('id') id: string,
    @Body('sortOrder') sortOrder: number,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<Category> {
    await this.idempotencyService.execute(
      `reorder-category:${id}:${sortOrder}`,
      idempotencyKey,
      () => this.categoriesService.reorder([{ id, sortOrder }]),
    );
    return this.categoriesService.findOneAdmin(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les suppressions multiples",
    required: true,
  })
  @ApiOperation({
    summary: 'Supprimer définitivement une catégorie (ADMIN uniquement)',
  })
  @ApiResponse({
    status: 204,
    description: 'Catégorie supprimée définitivement',
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<void> {
    await this.idempotencyService.execute(
      `delete-category:${id}`,
      idempotencyKey,
      () => this.categoriesService.remove(id),
    );
  }
}
