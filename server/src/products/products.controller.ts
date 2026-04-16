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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';
import type { CurrentUser } from '../interfaces/current-user.interface';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  ProductResponseDto,
  ProductListResponseDto,
  ProductDetailResponseDto,
  ProductDashboardDto,
  ManagerProductsSummaryDto,
  StockAlertResponseDto,
  ManagerDeactivationResultDto,
  CheckAvailabilityResultDto,
} from './dto/product-response.dto';

@ApiTags('Products')
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /**
   * Créer un nouveau produit
   * - MANAGER : peut créer un produit pour son propre compte
   * - ADMIN : peut créer un produit pour n'importe quel manager
   */
  @Post()
  @ApiOperation({ summary: 'Créer un nouveau produit' })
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
   * Récupérer tous les produits (avec filtres)
   * PUBLIC : accessible sans authentification pour les clients
   */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Lister tous les produits' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'managerId', required: false, type: String })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'lowStock', required: false, type: Boolean })
  @ApiResponse({ status: 200, type: ProductListResponseDto })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('managerId') managerId?: string,
    @Query('isActive') isActive?: string,
    @Query('lowStock') lowStock?: string,
    @Query('sortBy') sortBy?: string,
    @Query('order') order?: 'asc' | 'desc',
  ): Promise<ProductListResponseDto> {
    return this.productsService.findAll({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      search,
      categoryId,
      managerId,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      lowStock: lowStock !== undefined ? lowStock === 'true' : undefined,
      sortBy,
      order,
    });
  }

  /**
   * Récupérer un produit par ID
   * PUBLIC : accessible sans authentification pour les clients
   */
  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Récupérer un produit par ID' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async findById(@Param('id') id: string): Promise<ProductResponseDto> {
    return this.productsService.findById(id, false);
  }

  /**
   * Récupérer les détails complets d'un produit
   * PUBLIC : accessible sans authentification pour les clients
   */
  @Public()
  @Get(':id/details')
  @ApiOperation({ summary: "Récupérer les détails complets d'un produit" })
  @ApiResponse({ status: 200, type: ProductDetailResponseDto })
  async findDetailById(
    @Param('id') id: string,
  ): Promise<ProductDetailResponseDto> {
    return this.productsService.findDetailById(id);
  }

  /**
   * Mettre à jour un produit
   * - MANAGER : peut modifier uniquement ses propres produits
   * - ADMIN : peut modifier tous les produits
   */
  @Put(':id')
  @ApiOperation({ summary: 'Mettre à jour un produit' })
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
   * - MANAGER : peut supprimer uniquement ses propres produits
   * - ADMIN : peut supprimer tous les produits
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer un produit (soft delete)' })
  @ApiResponse({ status: 204 })
  async remove(
    @Param('id') id: string,
    @Request() req: { user: CurrentUser },
  ): Promise<void> {
    await this.productsService.remove(id, req.user.id, req.user.role);
  }

  /**
   * Suppression définitive d'un produit (admin uniquement)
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

  /**
   * Activer/Désactiver un produit
   */
  @Patch(':id/status')
  @ApiOperation({ summary: 'Activer/Désactiver un produit' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async toggleStatus(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
    @Request() req: { user: CurrentUser },
  ): Promise<ProductResponseDto> {
    return this.productsService.toggleStatus(
      id,
      isActive,
      req.user.id,
      req.user.role,
    );
  }

  /**
   * Mettre à jour le stock d'un produit
   */
  @Patch(':id/stock')
  @ApiOperation({ summary: "Mettre à jour le stock d'un produit" })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async updateStock(
    @Param('id') id: string,
    @Body('quantity') quantity: number,
    @Request() req: { user: CurrentUser },
  ): Promise<ProductResponseDto> {
    return this.productsService.updateStock(
      id,
      quantity,
      req.user.id,
      req.user.role,
    );
  }

  /**
   * Vérifier la disponibilité d'un produit
   */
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

  // ==================== ROUTES MANAGER ====================

  /**
   * Dashboard du manager (produits, stocks, alertes)
   */
  @Get('manager/dashboard')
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

    return this.productsService.getManagerDashboard(
      managerProfile.id,
      req.user.id,
      req.user.role,
    );
  }

  /**
   * Statistiques des produits du manager connecté
   */
  @Get('manager/stats')
  @ApiOperation({ summary: 'Statistiques des produits du manager' })
  @ApiResponse({ status: 200, type: ManagerProductsSummaryDto })
  async getManagerStats(
    @Request() req: { user: CurrentUser },
  ): Promise<ManagerProductsSummaryDto> {
    const managerProfile = await this.productsService.getManagerProfileByUserId(
      req.user.id,
    );
    if (!managerProfile) {
      throw new ForbiddenException('Profil manager non trouvé');
    }

    return this.productsService.getManagerStats(
      managerProfile.id,
      req.user.id,
      req.user.role,
    );
  }

  /**
   * Produits du manager connecté
   */
  @Get('manager/products')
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
      req.user.id,
      req.user.role,
      includeInactive === 'true',
    );
  }

  /**
   * Alertes stock bas pour le manager connecté
   */
  @Get('manager/alerts')
  @ApiOperation({ summary: 'Alertes stock bas pour le manager' })
  @ApiResponse({ status: 200, type: [StockAlertResponseDto] })
  async getManagerAlerts(
    @Request() req: { user: CurrentUser },
    @Query('threshold') threshold?: string,
  ): Promise<StockAlertResponseDto[]> {
    const managerProfile = await this.productsService.getManagerProfileByUserId(
      req.user.id,
    );
    if (!managerProfile) {
      throw new ForbiddenException('Profil manager non trouvé');
    }

    return this.productsService.getLowStockAlerts(
      managerProfile.id,
      threshold ? parseInt(threshold, 10) : 5,
    );
  }

  // ==================== ROUTES ADMIN ====================

  /**
   * Désactiver tous les produits d'un manager (cascade)
   */
  @Post('admin/deactivate-manager-products/:managerId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: "Désactiver tous les produits d'un manager (admin only)",
  })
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
   * Réactiver tous les produits d'un manager
   */
  @Post('admin/reactivate-manager-products/:managerId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: "Réactiver tous les produits d'un manager (admin only)",
  })
  async reactivateManagerProducts(
    @Param('managerId') managerId: string,
    @Request() req: { user: CurrentUser },
  ): Promise<{
    managerId: string;
    reactivatedAt: Date;
    reactivatedCount: number;
  }> {
    return this.productsService.reactivateManagerProducts(
      managerId,
      req.user.id,
    );
  }

  /**
   * Liste des produits d'un manager (pour admin)
   */
  @Get('admin/by-manager/:managerId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Liste des produits d'un manager (admin only)" })
  @ApiResponse({ status: 200, type: [ProductResponseDto] })
  async getProductsByManager(
    @Param('managerId') managerId: string,
    @Request() req: { user: CurrentUser },
    @Query('includeInactive') includeInactive?: string,
  ): Promise<ProductResponseDto[]> {
    return this.productsService.findByManager(
      managerId,
      req.user.id,
      req.user.role,
      includeInactive === 'true',
    );
  }

  /**
   * Alertes stock bas globales (pour admin)
   */
  @Get('admin/low-stock-alerts')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Alertes stock bas globales (admin only)' })
  @ApiResponse({ status: 200, type: [StockAlertResponseDto] })
  async getGlobalLowStockAlerts(
    @Query('threshold') threshold?: string,
  ): Promise<StockAlertResponseDto[]> {
    return this.productsService.getLowStockAlerts(
      undefined,
      threshold ? parseInt(threshold, 10) : 5,
    );
  }
}
