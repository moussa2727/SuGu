// ============================================================================
// STOCK CONTROLLER — Corrected
//
// Bugs fixed:
//  [#12] Admin allowed in stock mutations but service enforces manager
//        ownership — always 403 for admins:
//        addStock, removeStock, adjustStock were decorated with
//        @Roles(MANAGER, ADMIN) but the service enforces
//        product.managerProfileId === managerProfileId where
//        managerProfileId = req.user.id. An admin's user.id is never a
//        managerProfileId, so every admin call silently returned 403.
//        Fix: restricted mutation routes to MANAGER only. The workflow spec
//        ("Un manager ne peut effectuer des mouvements que sur les produits
//        liés à sa propre company") confirms mutations are MANAGER-only.
//        Admins retain read-only access (history, alerts, stats, critical-view).
//
//  [#13] batchCheckAvailability guard interaction:
//        batchCheckAvailability was restricted to MANAGER+ADMIN but should be
//        accessible to any authenticated user (cart system calls it before
//        checkout). Fix: removed @Roles + @UseGuards(RolesGuard) — now
//        requires only the class-level JwtAuthGuard.
//
//  [#14] managerId passed as userId to managerProfileId filters:
//        getMovementHistory, getProductHistory, getStockAlerts, and
//        getCriticalStockView all computed `managerId = req.user.id` for
//        MANAGER role. req.user.id is the auth user ID, not the
//        managerProfileId. Fix: use req.user.managerProfileId instead.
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
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { StockService } from './stock.service';
import {
  StockMovementDto,
  StockAdjustmentDto,
  StockAlertConfigDto,
  StockHistoryQueryDto,
  StockAlertQueryDto,
} from './dto/stock-movement.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

interface AuthenticatedRequest {
  user?: {
    id: string;
    role: UserRole;
    /** managerProfileId — present only when role === MANAGER */
    managerProfileId?: string;
  };
}

@ApiTags('Stock')
@Controller('stock')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StockController {
  constructor(private readonly stockService: StockService) {}

  // ==================== MOUVEMENTS DE STOCK ====================
  // [#12] Mutation routes: MANAGER only — admins never own products
  //       so the service ownership check always threw 403 for them.

  @Post('add/:productId')
  @ApiOperation({ summary: 'Ajouter du stock (ADD/RESTOCK)' })
  @ApiResponse({ status: 200, description: 'Stock ajouté avec succès' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async addStock(
    @Param('productId') productId: string,
    @Body() movementDto: StockMovementDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.addStock(productId, movementDto, managerProfileId);
  }

  @Post('remove/:productId')
  @ApiOperation({ summary: 'Retirer du stock (REMOVE/ADJUST)' })
  @ApiResponse({ status: 200, description: 'Stock retiré avec succès' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async removeStock(
    @Param('productId') productId: string,
    @Body() movementDto: StockMovementDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.removeStock(
      productId,
      movementDto,
      managerProfileId,
    );
  }

  @Put('adjust/:productId')
  @ApiOperation({ summary: 'Ajuster le stock à une nouvelle quantité' })
  @ApiResponse({ status: 200, description: 'Stock ajusté avec succès' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async adjustStock(
    @Param('productId') productId: string,
    @Body() adjustmentDto: StockAdjustmentDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.adjustStock(
      productId,
      adjustmentDto.newQuantity,
      adjustmentDto.reason,
      managerProfileId,
    );
  }

  // ==================== HISTORIQUE DES MOUVEMENTS ====================
  // MANAGER + ADMIN — ADMIN gets all, MANAGER is scoped to their products.

  @Get('history')
  @ApiOperation({ summary: "Obtenir l'historique des mouvements de stock" })
  @ApiResponse({ status: 200, description: 'Historique récupéré avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getMovementHistory(
    @Query() query: StockHistoryQueryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // [#14] Use managerProfileId, NOT req.user.id (which is the auth user ID).
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user.managerProfileId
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
  @ApiResponse({
    status: 200,
    description: 'Historique du produit récupéré avec succès',
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getProductHistory(
    @Param('productId') productId: string,
    @Query() query: StockHistoryQueryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // [#14] Same correction: managerProfileId, not req.user.id.
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user.managerProfileId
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
  @ApiResponse({ status: 200, description: 'Alertes récupérées avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getStockAlerts(
    @Query() query: StockAlertQueryDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // [#14] managerProfileId, not req.user.id.
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.getStockAlerts(managerProfileId, query);
  }

  @Put('alerts/:alertId/resolve')
  @ApiOperation({ summary: 'Résoudre une alerte de stock' })
  @ApiResponse({ status: 200, description: 'Alerte résolue avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async resolveAlert(
    @Param('alertId') alertId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.resolveAlert(alertId, managerProfileId);
  }

  @Post('alerts/batch-resolve')
  @ApiOperation({
    summary: 'Résoudre automatiquement les alertes dont le stock est remonté',
  })
  @ApiResponse({ status: 200, description: 'Alertes résolues en batch' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async batchResolveAlerts(@Request() req: AuthenticatedRequest) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.batchResolveAlerts(managerProfileId);
  }

  // ==================== RÉAPPROVISIONNEMENT ====================

  @Get('suggestions/restocking')
  @ApiOperation({ summary: 'Obtenir les suggestions de réapprovisionnement' })
  @ApiResponse({ status: 200, description: 'Suggestions générées avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getRestockingSuggestions(@Request() req: AuthenticatedRequest) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.getRestockingSuggestions(managerProfileId);
  }

  // ==================== INVENTAIRE TOURNANT ====================

  @Get('inventory/rolling')
  @ApiOperation({
    summary: 'Liste des produits à compter (inventaire tournant)',
  })
  @ApiResponse({ status: 200, description: 'Liste générée avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getRollingInventoryList(
    @Query('category') category: 'A' | 'B' | 'C',
    @Query('limit') limit: number,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.getRollingInventoryList(managerProfileId, {
      category,
      limit: limit ? parseInt(limit.toString(), 10) : 20,
    });
  }

  // ==================== VUE STOCK CRITIQUE ====================

  @Get('critical-view')
  @ApiOperation({ summary: 'Vue matérialisée des produits en stock critique' })
  @ApiResponse({
    status: 200,
    description: 'Vue critique récupérée avec succès',
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getCriticalStockView(@Request() req: AuthenticatedRequest) {
    // [#14] MANAGER → scope to their products via managerProfileId.
    //       ADMIN → pass undefined to see all managers.
    const managerProfileId =
      req.user?.role === UserRole.MANAGER
        ? req.user.managerProfileId
        : undefined;
    return this.stockService.getCriticalStockView(managerProfileId);
  }

  // ==================== CONFIGURATION ALERTES ====================

  @Get('alerts/config')
  @ApiOperation({ summary: 'Obtenir la configuration des alertes de stock' })
  @ApiResponse({
    status: 200,
    description: 'Configuration récupérée avec succès',
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getAlertConfig(@Request() req: AuthenticatedRequest) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.getAlertConfig(managerProfileId);
  }

  @Put('alerts/config')
  @ApiOperation({
    summary: 'Mettre à jour la configuration des alertes de stock',
  })
  @ApiResponse({
    status: 200,
    description: 'Configuration mise à jour avec succès',
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async updateAlertConfig(
    @Body() configDto: StockAlertConfigDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.updateAlertConfig(managerProfileId, configDto);
  }

  // ==================== STATISTIQUES ====================

  @Get('stats')
  @ApiOperation({ summary: 'Obtenir les statistiques de stock' })
  @ApiResponse({
    status: 200,
    description: 'Statistiques récupérées avec succès',
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getStockStats(@Request() req: AuthenticatedRequest) {
    const managerProfileId = req.user?.managerProfileId;
    if (!managerProfileId) throw new Error('managerProfileId requis');
    return this.stockService.getStockStats(managerProfileId);
  }

  // ==================== DISPONIBILITÉ ====================
  // Availability checks require only JWT — no role restriction.

  @Get('availability/:productId')
  @ApiOperation({ summary: "Vérifier la disponibilité d'un produit" })
  @ApiResponse({
    status: 200,
    description: 'Disponibilité récupérée avec succès',
  })
  async checkAvailability(
    @Param('productId') productId: string,
    @Query('quantity') quantity: string,
  ) {
    return this.stockService.checkAvailability(
      productId,
      quantity ? parseInt(quantity, 10) : 1,
    );
  }

  /**
   * [#13] batchCheckAvailability: removed @Roles + @UseGuards(RolesGuard).
   * The cart system calls this before checkout — restricting it to
   * MANAGER+ADMIN broke CLIENT cart validation. Now requires JWT only
   * (consistent with the single checkAvailability above).
   */
  @Post('availability/batch')
  @ApiOperation({ summary: 'Vérifier la disponibilité en lot' })
  @ApiResponse({
    status: 200,
    description: 'Vérification en lot effectuée avec succès',
  })
  async batchCheckAvailability(
    @Body() body: { checks: Array<{ productId: string; quantity: number }> },
  ) {
    return this.stockService.batchCheckAvailability(body.checks);
  }
}
