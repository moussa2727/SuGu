// ============================================================================
// PRODUCTS CONTROLLER
// ============================================================================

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
  ApiHeader,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { ProductOwnershipGuard } from '@/common/guards/product-ownership.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { PriceHistory, UserRole } from '@prisma/client';
import { CurrentUser } from '@/interfaces/current-user.interface';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  ProductResponseDto,
  ProductListResponseDto,
  ProductDetailResponseDto,
  ProductDashboardDto,
  StockAlertResponseDto,
  CheckAvailabilityResultDto,
  ManagerDeactivationResultDto,
} from './dto/product-response.dto';
import { StockMovementDto } from './dto/stock-movement.dto';
import { PriceUpdateDto } from './dto/price-update.dto';
import { IdempotencyService } from '@/common/services/idempotency.service';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';

@ApiTags('Products')
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ==================== MANAGER: create / modify / delete ====================

  @Post()
  @Roles(UserRole.MANAGER)
  @ApiHeader({ name: 'idempotency-key', required: true })
  async create(
    @Body() createProductDto: CreateProductDto,
    @Request() req: { user: CurrentUser },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<ProductResponseDto> {
    return this.idempotencyService.execute(
      `create-product:${req.user.id}`,
      idempotencyKey,
      () =>
        this.productsService.create(
          createProductDto,
          req.user.id,
          req.user.role,
        ),
    );
  }

  @Put(':id')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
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

  @Delete(':id')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiOperation({ summary: 'Supprimer un produit (soft delete)' })
  @ApiResponse({ status: 204 })
  async remove(
    @Param('id') id: string,
    @Request() req: { user: CurrentUser },
  ): Promise<void> {
    await this.productsService.remove(id, req.user.id, req.user.role);
  }

  // ==================== ADMIN: status / hard delete ====================

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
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

  // ==================== PUBLIC: catalogue ====================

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

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Récupérer un produit par ID (public)' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async findById(@Param('id') id: string): Promise<ProductResponseDto> {
    return this.productsService.findById(id);
  }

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

  // ==================== MANAGER: dashboard + internal ====================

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

  @Post(':id/stock/manual')
  @Roles(UserRole.MANAGER)
  @ApiHeader({ name: 'idempotency-key', required: true })
  async updateStockManual(
    @Param('id') id: string,
    @Body() data: StockMovementDto,
    @Request() req: { user: CurrentUser },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<ProductResponseDto> {
    return this.idempotencyService.execute(
      `stock-movement:${id}:${data.type}:${data.quantity}`,
      idempotencyKey,
      () =>
        this.productsService.updateStockManual(
          id,
          data.quantity,
          data.type,
          req.user.id,
          data.reason,
          data.reference,
        ),
    );
  }

  @Post(':id/price')
  @Roles(UserRole.MANAGER)
  @ApiHeader({ name: 'idempotency-key', required: true })
  async updatePrice(
    @Param('id') id: string,
    @Body() data: PriceUpdateDto,
    @Request() req: { user: CurrentUser },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<ProductResponseDto> {
    return this.idempotencyService.execute(
      `price-update:${id}:${data.price}`,
      idempotencyKey,
      () =>
        this.productsService.updatePrice(
          id,
          data.price,
          data.discountPrice ?? null,
          req.user.id,
          data.reason,
        ),
    );
  }

  /**
   * [P9] FIX: getPriceHistory now has explicit role guard.
   * Only MANAGER (owner) or ADMIN may read price history.
   * Previously had no @Roles() decorator → any authenticated user could access.
   */
  @Get(':id/price/history')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Historique des changements de prix (MANAGER/ADMIN)',
  })
  async getPriceHistory(@Param('id') id: string): Promise<PriceHistory[]> {
    return this.productsService.getPriceHistory(id);
  }

  // ==================== ADMIN: global management ====================

  /**
   * [P1] FIX: Route was /admin/deactivate-manager-products/:managerId but the
   * service used the param as a userId. Route now uses :managerProfileId and
   * the service accepts a managerProfileId directly.
   */
  @Post('admin/deactivate-manager-products/:managerProfileId')
  @Roles(UserRole.ADMIN)
  @ApiHeader({ name: 'idempotency-key', required: true })
  async deactivateManagerProducts(
    @Param('managerProfileId') managerProfileId: string,
    @Request() req: { user: CurrentUser },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<ManagerDeactivationResultDto> {
    return this.idempotencyService.execute(
      `deactivate-manager-products:${managerProfileId}`,
      idempotencyKey,
      () =>
        this.productsService.deactivateManagerProducts(
          managerProfileId,
          req.user.id,
        ),
    );
  }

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

  // ==================== TECHNICAL ====================

  @Public()
  @Post(':id/view')
  @ApiOperation({ summary: 'Enregistrer une vue de produit' })
  @ApiResponse({ status: 204 })
  async recordProductView(
    @Param('id') id: string,
    @Headers('x-session-id') sessionId: string,
    @Request() req: { user?: CurrentUser },
  ): Promise<void> {
    await this.productsService.recordProductView(id, sessionId, req?.user?.id);
  }
}
