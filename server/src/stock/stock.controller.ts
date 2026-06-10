// stock.controller.ts
// ============================================================================
// STOCK CONTROLLER - MANAGER ONLY (ADMIN n'a PAS accès)
// ============================================================================

import {
  Controller,
  Get,
  Post,
  Put,
  Query,
  Param,
  Body,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { StockService } from './stock.service';
import {
  StockMovementDto,
  StockAdjustmentDto,
  StockAlertConfigDto,
  StockHistoryQueryDto,
  StockAlertQueryDto,
} from './dto/stock-movement.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { IdempotencyService } from '@/common/services/idempotency.service';

interface AuthenticatedRequest {
  user?: {
    id: string;
    role: UserRole;
    managerProfileId?: string;
  };
}

@ApiTags('Stock')
@Controller('stock')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StockController {
  constructor(
    private readonly stockService: StockService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ==================== MOUVEMENTS DE STOCK ====================

  @Post('add/:productId')
  @ApiOperation({ summary: 'Ajouter du stock (ADD/RESTOCK)' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  async addStock(
    @Param('productId') productId: string,
    @Body() movementDto: StockMovementDto,
    @Request() req: AuthenticatedRequest,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.idempotencyService.execute(
      `stock-add:${productId}:${movementDto.quantity}`,
      idempotencyKey,
      () =>
        this.stockService.addStock(productId, movementDto, managerProfileId),
    );
  }

  @Post('remove/:productId')
  @ApiOperation({ summary: 'Retirer du stock (REMOVE/ADJUST)' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  async removeStock(
    @Param('productId') productId: string,
    @Body() movementDto: StockMovementDto,
    @Request() req: AuthenticatedRequest,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.idempotencyService.execute(
      `stock-remove:${productId}:${movementDto.quantity}`,
      idempotencyKey,
      () =>
        this.stockService.removeStock(productId, movementDto, managerProfileId),
    );
  }

  @Put('adjust/:productId')
  @ApiOperation({ summary: 'Ajuster le stock à une nouvelle quantité' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  async adjustStock(
    @Param('productId') productId: string,
    @Body() adjustmentDto: StockAdjustmentDto,
    @Request() req: AuthenticatedRequest,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.idempotencyService.execute(
      `stock-adjust:${productId}:${adjustmentDto.newQuantity}`,
      idempotencyKey,
      () =>
        this.stockService.adjustStock(
          productId,
          adjustmentDto.newQuantity,
          adjustmentDto.reason,
          managerProfileId,
        ),
    );
  }

  // ==================== HISTORIQUE DES MOUVEMENTS ====================

  @Get('history')
  @ApiOperation({ summary: "Obtenir l'historique des mouvements de stock" })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getMovementHistory(
    @Query() query: StockHistoryQueryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getMovementHistory({
      ...query,
      managerProfileId,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
    });
  }

  @Get('history/:productId')
  @ApiOperation({
    summary: "Obtenir l'historique des mouvements pour un produit",
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getProductHistory(
    @Param('productId') productId: string,
    @Query() query: StockHistoryQueryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getMovementHistory({
      productId,
      managerProfileId,
      ...query,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
    });
  }

  // ==================== ALERTES STOCK ====================

  @Get('alerts')
  @ApiOperation({ summary: 'Obtenir les alertes de stock' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getStockAlerts(
    @Query() query: StockAlertQueryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getStockAlerts(managerProfileId, query);
  }

  @Put('alerts/:alertId/resolve')
  @ApiOperation({ summary: 'Résoudre une alerte de stock' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  async resolveAlert(
    @Param('alertId') alertId: string,
    @Request() req: AuthenticatedRequest,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.idempotencyService.execute(
      `resolve-alert:${alertId}`,
      idempotencyKey,
      () => this.stockService.resolveAlert(alertId, managerProfileId),
    );
  }

  @Post('alerts/batch-resolve')
  @ApiOperation({ summary: 'Résoudre automatiquement les alertes' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  async batchResolveAlerts(
    @Request() req: AuthenticatedRequest,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.idempotencyService.execute(
      `batch-resolve-alerts:${managerProfileId || 'admin'}`,
      idempotencyKey,
      () => this.stockService.batchResolveAlerts(managerProfileId),
    );
  }

  // ==================== RÉAPPROVISIONNEMENT ====================

  @Get('suggestions/restocking')
  @ApiOperation({ summary: 'Obtenir les suggestions de réapprovisionnement' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getRestockingSuggestions(@Request() req: AuthenticatedRequest) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getRestockingSuggestions(managerProfileId);
  }

  // ==================== INVENTAIRE TOURNANT ====================

  @Get('inventory/rolling')
  @ApiOperation({
    summary: 'Liste des produits à compter (inventaire tournant)',
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getRollingInventoryList(
    @Query('category') category: 'A' | 'B' | 'C',
    @Query('limit') limit: number,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getRollingInventoryList(managerProfileId, {
      category,
      limit: limit ? parseInt(limit.toString(), 10) : 20,
    });
  }

  // ==================== VUE STOCK CRITIQUE ====================

  @Get('critical-view')
  @ApiOperation({ summary: 'Vue matérialisée des produits en stock critique' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getCriticalStockView(@Request() req: AuthenticatedRequest) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getCriticalStockView(managerProfileId);
  }

  // ==================== CONFIGURATION ALERTES ====================

  @Get('alerts/config')
  @ApiOperation({ summary: 'Obtenir la configuration des alertes de stock' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getAlertConfig(@Request() req: AuthenticatedRequest) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getAlertConfig(managerProfileId);
  }

  @Put('alerts/config')
  @ApiOperation({ summary: 'Mettre à jour la configuration des alertes' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  async updateAlertConfig(
    @Body() configDto: StockAlertConfigDto,
    @Request() req: AuthenticatedRequest,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.idempotencyService.execute(
      `update-alert-config:${managerProfileId}:${JSON.stringify(configDto)}`,
      idempotencyKey,
      () => this.stockService.updateAlertConfig(managerProfileId, configDto),
    );
  }

  // ==================== STATISTIQUES ====================

  @Get('stats')
  @ApiOperation({ summary: 'Obtenir les statistiques de stock' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getStockStats(@Request() req: AuthenticatedRequest) {
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user?.managerProfileId
        : undefined;

    return this.stockService.getStockStats(managerProfileId);
  }

  // ==================== DISPONIBILITÉ ====================

  @Get('availability/:productId')
  @ApiOperation({ summary: "Vérifier la disponibilité d'un produit" })
  async checkAvailability(
    @Param('productId') productId: string,
    @Query('quantity') quantity: string,
  ) {
    return this.stockService.checkAvailability(
      productId,
      quantity ? parseInt(quantity, 10) : 1,
    );
  }

  @Post('availability/batch')
  @ApiOperation({ summary: 'Vérifier la disponibilité en lot' })
  async batchCheckAvailability(
    @Body() body: { checks: Array<{ productId: string; quantity: number }> },
  ) {
    return this.stockService.batchCheckAvailability(body.checks);
  }
}
