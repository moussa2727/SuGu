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
import type { CurrentUser } from '@/interfaces/current-user.interface';
import { StockService } from './stock.service';
import {
  StockMovementDto,
  StockAdjustmentDto,
  StockAlertConfigDto,
} from './dto/stock-movement.dto';
import {
  StockHistoryQueryDto,
  StockAlertQueryDto,
} from './dto/stock-movement.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Stock')
@Controller('stock')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StockController {
  constructor(private readonly stockService: StockService) {}

  // ==================== MOUVEMENTS DE STOCK ====================

  @Post('add/:productId')
  @ApiOperation({ summary: 'Ajouter du stock (ADD/RESTOCK/RETURN)' })
  @ApiResponse({ status: 200, description: 'Stock ajouté avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async addStock(
    @Param('productId') productId: string,
    @Body() movementDto: StockMovementDto,
    @Request() req: { user?: CurrentUser },
  ) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.addStock(productId, movementDto, req.user.id);
  }

  @Post('remove/:productId')
  @ApiOperation({ summary: 'Retirer du stock (REMOVE/ORDER/ADJUST)' })
  @ApiResponse({ status: 200, description: 'Stock retiré avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async removeStock(
    @Param('productId') productId: string,
    @Body() movementDto: StockMovementDto,
    @Request() req: { user?: CurrentUser },
  ) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.removeStock(productId, movementDto, req.user.id);
  }

  @Put('adjust/:productId')
  @ApiOperation({ summary: 'Ajuster le stock à une nouvelle quantité' })
  @ApiResponse({ status: 200, description: 'Stock ajusté avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async adjustStock(
    @Param('productId') productId: string,
    @Body() adjustmentDto: StockAdjustmentDto,
    @Request() req: { user?: CurrentUser },
  ) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.adjustStock(
      productId,
      adjustmentDto.newQuantity,
      adjustmentDto.reason,
      req.user.id,
    );
  }

  // ==================== HISTORIQUE DES MOUVEMENTS ====================

  @Get('history')
  @ApiOperation({ summary: "Obtenir l'historique des mouvements de stock" })
  @ApiResponse({ status: 200, description: 'Historique récupéré avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getMovementHistory(
    @Query() query: StockHistoryQueryDto,
    @Request() req: { user?: CurrentUser },
  ) {
    const managerId = req.user?.role === 'MANAGER' ? req.user.id : undefined;

    return this.stockService.getMovementHistory({
      ...query,
      managerId,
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
    @Request() req: { user?: CurrentUser },
  ) {
    const managerId = req.user?.role === 'MANAGER' ? req.user.id : undefined;

    return this.stockService.getMovementHistory({
      productId,
      managerId,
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
    @Request() req: { user?: CurrentUser },
  ) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.getStockAlerts(req.user.id, query);
  }

  @Put('alerts/:alertId/resolve')
  @ApiOperation({ summary: 'Résoudre une alerte de stock' })
  @ApiResponse({ status: 200, description: 'Alerte résolue avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async resolveAlert(
    @Param('alertId') alertId: string,
    @Request() req: { user?: CurrentUser },
  ) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.resolveAlert(alertId, req.user.id);
  }

  @Post('alerts/batch-resolve')
  @ApiOperation({
    summary: 'Résoudre automatiquement les alertes dont le stock est remonté',
  })
  @ApiResponse({ status: 200, description: 'Alertes résolues en batch' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async batchResolveAlerts(@Request() req: { user?: CurrentUser }) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.batchResolveAlerts(req.user.id);
  }

  // ==================== RÉAPPROVISIONNEMENT ====================

  @Get('suggestions/restocking')
  @ApiOperation({ summary: 'Obtenir les suggestions de réapprovisionnement' })
  @ApiResponse({ status: 200, description: 'Suggestions générées avec succès' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getRestockingSuggestions(@Request() req: { user?: CurrentUser }) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.getRestockingSuggestions(req.user.id);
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
    @Request() req: { user?: CurrentUser },
  ) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.getRollingInventoryList(req.user.id, {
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
  async getCriticalStockView(@Request() req: { user?: CurrentUser }) {
    const managerId = req.user?.role === 'MANAGER' ? req.user.id : undefined;
    return this.stockService.getCriticalStockView(managerId);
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
  async getAlertConfig(@Request() req: { user?: CurrentUser }) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.getAlertConfig(req.user.id);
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
    @Request() req: { user?: CurrentUser },
  ) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.updateAlertConfig(req.user.id, configDto);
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
  async getStockStats(@Request() req: { user?: CurrentUser }) {
    if (!req.user?.id) {
      throw new Error('User ID required');
    }
    return this.stockService.getStockStats(req.user.id);
  }

  // ==================== DISPONIBILITÉ ====================

  @Get('availability/:productId')
  @ApiOperation({ summary: 'Vérifier la disponibilité dun produit' })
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

  @Post('availability/batch')
  @ApiOperation({ summary: 'Vérifier la disponibilité en lot' })
  @ApiResponse({
    status: 200,
    description: 'Vérification en lot effectuée avec succès',
  })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async batchCheckAvailability(
    @Body() body: { checks: Array<{ productId: string; quantity: number }> },
  ) {
    return this.stockService.batchCheckAvailability(body.checks);
  }
}
