import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Body,
  Param,
  Query,
  Headers,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { PriceHistory, UserRole } from '@prisma/client';
import { CurrentUser } from '@/interfaces/current-user.interface';
import { ProductsService } from '@/products/products.service';
import { CreateProductDto } from '@/products/dto/create-product.dto';
import { UpdateProductDto } from '@/products/dto/update-product.dto';
import {
  ProductResponseDto,
  ProductListResponseDto,
  ProductDetailResponseDto,
  ProductDashboardDto,
  StockAlertResponseDto,
  CheckAvailabilityResultDto,
  ManagerDeactivationResultDto,
} from '@/products/dto/product-response.dto';
import { StockMovementDto } from '@/products/dto/stock-movement.dto';
import { PriceUpdateDto } from '@/products/dto/price-update.dto';

@ApiTags('Products')
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // ==================== ROUTES MANAGER (création / modification / suppression) ====================

  /**
   * Créer un nouveau produit
   * MANAGER uniquement (ADMIN ne peut PAS créer)
   * - Vérifie que la company du manager est active
   * - Vérifie que le manager est vérifié
   * - Génère slug automatiquement si absent
   * - Calcule discountPrice si discount fourni
   * - Initialise stockQuantity à 0, isOutOfStock à true
   * - Émet WebSocket product:created sur la room company
   */
  @Post()
  @Roles(UserRole.MANAGER) // MANAGER ONLY
  @ApiOperation({ summary: 'Créer un nouveau produit (manager uniquement)' })
  @ApiResponse({ status: 201, type: ProductResponseDto })
  async create(
    @Body() createProductDto: CreateProductDto,
    @Request() req: { user: CurrentUser },
  ): Promise<ProductResponseDto> {
    return this.productsService.create(
      createProductDto,
      req.user.id,
      req.user.role,
    );
  }

  /**
   * Mettre à jour un produit
   * MANAGER uniquement (ADMIN ne peut PAS modifier le contenu)
   * - Vérifie que le produit appartient au manager
   * - Si prix modifié : crée PriceHistory + impact panier
   * - Si slug modifié : vérifie unicité globale
   * - Met à jour updatedBy
   * - Émet WebSocket product:updated sur la room company
   */
  @Put(':id')
  @Roles(UserRole.MANAGER) // MANAGER ONLY
  @ApiOperation({ summary: 'Mettre à jour un produit (manager uniquement)' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
    @Request() req: { user: CurrentUser },
  ): Promise<ProductResponseDto> {
    return this.productsService.update(
      id,
      updateProductDto,
      req.user.id,
      req.user.role,
    );
  }

  /**
   * Supprimer un produit (soft delete)
   * MANAGER uniquement
   * - Vérifie que le produit appartient au manager
   * - Vérifie qu'il n'y a pas de commandes en cours
   * - Soft delete uniquement (isDeleted = true)
   * - Décrémente les compteurs du manager
   * - Retire le produit de tous les paniers actifs
   * - Émet WebSocket product:deleted
   * - RESTAURATION NON AUTORISÉE (définitif côté manager)
   */
  @Delete(':id')
  @Roles(UserRole.MANAGER)
  @ApiOperation({
    summary: 'Supprimer un produit (soft delete - définitif pour le manager)',
  })
  @ApiResponse({ status: 204 })
  async remove(
    @Param('id') id: string,
    @Request() req: { user: CurrentUser },
  ): Promise<void> {
    await this.productsService.remove(id, req.user.id, req.user.role);
  }

  // ==================== ROUTES ADMIN (uniquement gestion statut / cascade) ====================

  /**
   * Activer/Désactiver un produit
   * ADMIN uniquement (manager ne peut pas désactiver ses propres produits via cette route)
   * - Admin peut activer/désactiver n'importe quel produit
   * - Marque CartItem.isUnavailable à true pour tous les paniers contenant ce produit (si désactivation)
   * - Émet WebSocket product:deactivated sur la room company + role:CLIENT
   */
  @Patch(':id/status')
  @Roles(UserRole.ADMIN) // ADMIN ONLY
  @ApiOperation({ summary: 'Activer/Désactiver un produit (admin uniquement)' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async toggleStatus(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
    @Body('reason') reason: string,
    @Request() req: { user: CurrentUser },
  ): Promise<ProductResponseDto> {
    return this.productsService.toggleStatus(
      id,
      isActive,
      req.user.id,
      req.user.role,
      reason,
    );
  }

  /**
   * Suppression définitive d'un produit
   * ADMIN uniquement
   */
  @Delete(':id/hard')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Supprimer définitivement un produit (admin only)' })
  @ApiResponse({ status: 204 })
  async hardRemove(
    @Param('id') id: string,
    @Request() req: { user: CurrentUser },
  ): Promise<void> {
    return this.productsService.hardRemove(id, req.user.id);
  }

  // ==================== ROUTES PUBLIQUES (visibilité stricte) ====================

  /**
   * Récupérer tous les produits (avec filtres)
   * PUBLIC
   * APPLIQUE LA RÈGLE DE VISIBILITÉ COMPLÈTE:
   * - product.isActive === true
   * - product.isDeleted === false
   * - managerProfile.user.isActive === true
   * - managerProfile.companyIsActive === true
   */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Lister tous les produits (public)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiResponse({ status: 200, type: ProductListResponseDto })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('sortBy') sortBy?: string,
    @Query('order') order?: 'asc' | 'desc',
  ): Promise<ProductListResponseDto> {
    return this.productsService.findAll({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      search,
      categoryId,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      sortBy,
      order,
    });
  }

  /**
   * Récupérer un produit par ID
   * PUBLIC
   * APPLIQUE LA MÊME RÈGLE DE VISIBILITÉ COMPLÈTE
   */
  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Récupérer un produit par ID (public)' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async findById(@Param('id') id: string): Promise<ProductResponseDto> {
    return this.productsService.findById(id);
  }

  /**
   * Récupérer les détails complets d'un produit
   * PUBLIC
   */
  @Public()
  @Get(':id/details')
  @ApiOperation({
    summary: "Récupérer les détails complets d'un produit (public)",
  })
  @ApiResponse({ status: 200, type: ProductDetailResponseDto })
  async findDetailById(
    @Param('id') id: string,
    @Headers('x-session-id') sessionId?: string,
    @Request() req?: { user?: CurrentUser },
  ): Promise<ProductDetailResponseDto> {
    if (sessionId) {
      await this.productsService.recordProductView(
        id,
        sessionId,
        req?.user?.id,
      );
    }
    return this.productsService.findDetailById(id);
  }

  /**
   * Vérifier la disponibilité d'un produit
   * PUBLIC
   */
  @Public()
  @Get(':id/availability')
  @ApiOperation({ summary: "Vérifier la disponibilité d'un produit" })
  @ApiResponse({ status: 200, type: CheckAvailabilityResultDto })
  async checkAvailability(
    @Param('id') id: string,
    @Query('quantity') quantity?: string,
  ): Promise<CheckAvailabilityResultDto> {
    return this.productsService.checkAvailability(
      id,
      quantity ? parseInt(quantity, 10) : 1,
    );
  }

  // ==================== ROUTES MANAGER (dashboard + gestion interne) ====================

  /**
   * Dashboard du manager
   * MANAGER uniquement
   */
  @Get('manager/dashboard')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Dashboard du manager' })
  @ApiResponse({ status: 200, type: ProductDashboardDto })
  async getManagerDashboard(
    @Request() req: { user: CurrentUser },
  ): Promise<ProductDashboardDto> {
    const managerProfile = await this.productsService.getManagerProfileByUserId(
      req.user.id,
    );
    if (!managerProfile) {
      throw new ForbiddenException('Profil manager non trouvé');
    }
    return this.productsService.getManagerDashboard(managerProfile.id);
  }

  /**
   * Produits du manager
   * MANAGER uniquement (voit tous ses produits, y compris inactifs)
   */
  @Get('manager/products')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Liste des produits du manager' })
  @ApiResponse({ status: 200, type: [ProductResponseDto] })
  async getManagerProducts(
    @Request() req: { user: CurrentUser },
    @Query('includeInactive') includeInactive?: string,
  ): Promise<ProductResponseDto[]> {
    const managerProfile = await this.productsService.getManagerProfileByUserId(
      req.user.id,
    );
    if (!managerProfile) {
      throw new ForbiddenException('Profil manager non trouvé');
    }
    return this.productsService.findByManager(
      managerProfile.id,
      includeInactive === 'true',
    );
  }

  /**
   * Mise à jour du stock manuelle
   * MANAGER uniquement
   */
  @Post(':id/stock/manual')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Mise à jour manuelle du stock (ADD/REMOVE)' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async updateStockManual(
    @Param('id') id: string,
    @Body() data: StockMovementDto,
    @Request() req: { user: CurrentUser },
  ): Promise<ProductResponseDto> {
    return this.productsService.updateStockManual(
      id,
      data.quantity,
      data.type,
      req.user.id,
      data.reason,
      data.reference,
    );
  }

  /**
   * Mise à jour du prix avec historique
   * MANAGER uniquement
   */
  @Post(':id/price')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Mettre à jour le prix avec historique' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async updatePrice(
    @Param('id') id: string,
    @Body() data: PriceUpdateDto,
    @Request() req: { user: CurrentUser },
  ): Promise<ProductResponseDto> {
    return this.productsService.updatePrice(
      id,
      data.price,
      data.discountPrice ?? null,
      req.user.id,
      data.reason,
    );
  }

  // ==================== ROUTES ADMIN (gestion globale) ====================

  /**
   * Désactiver tous les produits d'un manager (cascade)
   * ADMIN uniquement
   */
  @Post('admin/deactivate-manager-products/:managerId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Désactiver tous les produits d'un manager" })
  @ApiResponse({ status: 200, type: ManagerDeactivationResultDto })
  async deactivateManagerProducts(
    @Param('managerId') managerId: string,
    @Request() req: { user: CurrentUser },
  ): Promise<ManagerDeactivationResultDto> {
    return this.productsService.deactivateManagerProducts(
      managerId,
      req.user.id,
    );
  }

  /**
   * Alertes stock bas globales
   * ADMIN uniquement
   */
  @Get('admin/low-stock-alerts')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Alertes stock bas globales' })
  @ApiResponse({ status: 200, type: [StockAlertResponseDto] })
  async getGlobalLowStockAlerts(
    @Query('threshold') threshold?: string,
  ): Promise<StockAlertResponseDto[]> {
    return this.productsService.getLowStockAlerts(
      undefined,
      threshold ? parseInt(threshold, 10) : 5,
    );
  }

  // ==================== ROUTES TECHNIQUES ====================

  @Public()
  @Post(':id/view')
  @ApiOperation({ summary: 'Enregistrer une vue de produit' })
  @ApiResponse({ status: 204 })
  async recordProductView(
    @Param('id') id: string,
    @Headers('x-session-id') sessionId: string,
    @Request() req: { user?: CurrentUser },
  ): Promise<void> {
    if (!sessionId) {
      throw new ForbiddenException('Session ID requis');
    }
    await this.productsService.recordProductView(id, sessionId, req.user?.id);
  }

  @Get(':id/price/history')
  @ApiOperation({ summary: 'Historique des changements de prix' })
  @ApiResponse({ status: 200 })
  async getPriceHistory(@Param('id') id: string): Promise<PriceHistory[]> {
    return this.productsService.getPriceHistory(id);
  }
}
