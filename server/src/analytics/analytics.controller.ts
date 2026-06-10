// analytics.controller.ts - Version corrigée

import {
  Controller,
  Get,
  Query,
  UseGuards,
  Param,
  Post,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiQuery,
  ApiParam,
  ApiHeader,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import type {
  CurrentUserPayload,
  CurrentUser as CurrentUserType,
} from '@/interfaces/current-user.interface';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { IdempotencyService } from '@/common/services/idempotency.service';
import {
  AnalyticsService,
  DashboardStats,
  SalesReport,
  ManagerDashboardStats,
  RevenueCalculation,
} from './analytics.service';
import * as analyticsPeriodHelper from './analytics.period.helper';

@ApiTags('Analytics')
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ==================== DASHBOARD GLOBAL (ADMIN + MANAGER) ====================

  @Get('dashboard')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Statistiques du tableau de bord' })
  @ApiResponse({ status: 200, description: 'Statistiques globales' })
  async getDashboardStats(): Promise<DashboardStats> {
    return this.analyticsService.getDashboardStats();
  }

  // ==================== SALES REPORT (ADMIN + MANAGER) ====================

  @Get('sales')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Rapport de ventes' })
  @ApiQuery({
    name: 'days',
    required: false,
    type: Number,
    description: 'Nombre de jours (défaut: 30)',
  })
  @ApiResponse({ status: 200, description: 'Rapport de ventes par jour' })
  async getSalesReport(@Query('days') days?: string): Promise<SalesReport[]> {
    const daysNum = days ? parseInt(days, 10) : 30;
    return this.analyticsService.getSalesReport(daysNum);
  }

  // ==================== TOP PRODUCTS (ADMIN + MANAGER) ====================

  @Get('top-products')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Produits les plus vendus' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Nombre de produits (défaut: 10)',
  })
  @ApiResponse({ status: 200, description: 'Top produits par ventes' })
  async getTopProducts(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.analyticsService.getTopProducts(limitNum);
  }

  // ==================== MANAGER STATS (ADMIN ONLY) ====================

  @Get('managers')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Statistiques des managers' })
  @ApiResponse({ status: 200, description: 'Stats par manager' })
  async getManagerStats() {
    return this.analyticsService.getManagerStats();
  }

  // ==================== MANAGER DASHBOARD (MANAGER + ADMIN) ====================

  @Get('manager/dashboard/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Dashboard du manager' })
  @ApiParam({
    name: 'managerId',
    description: 'ID du profil manager (optionnel pour MANAGER)',
  })
  async getManagerDashboard(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserPayload,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<ManagerDashboardStats> {
    // Pour un MANAGER, ignorer le paramètre URL et utiliser celui du token
    let targetManagerId = managerId;

    if (user.role === UserRole.MANAGER) {
      if (!user.managerProfileId) {
        throw new BadRequestException(
          'managerProfileId est manquant dans le token',
        );
      }
      targetManagerId = user.managerProfileId;
    }

    const period =
      from && to
        ? {
            from: new Date(from),
            to: new Date(to),
          }
        : undefined;

    return this.analyticsService.getManagerDashboard(
      targetManagerId,
      user,
      period,
    );
  }

  // ==================== MANAGER REVENUE CALCULATION (MANAGER + ADMIN) ====================

  @Get('manager/revenue/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Calculs clés du manager (CA, panier moyen, conversion)',
  })
  @ApiParam({ name: 'managerId', description: 'ID du profil manager' })
  @ApiQuery({ name: 'from', required: false, description: 'Date de début' })
  @ApiQuery({ name: 'to', required: false, description: 'Date de fin' })
  @ApiResponse({ status: 200, description: 'Calculs clés' })
  async getRevenueCalculation(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserType,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<RevenueCalculation> {
    // Si c'est un MANAGER, utiliser son propre managerProfileId
    let targetManagerId = managerId;
    if (user.role === UserRole.MANAGER) {
      targetManagerId = user.managerProfileId!;
    }

    const period =
      from && to
        ? {
            from: new Date(from),
            to: new Date(to),
          }
        : undefined;

    return this.analyticsService.getRevenueCalculation(
      targetManagerId,
      user,
      period,
    );
  }

  // ==================== MANAGER COMMISSIONS (MANAGER + ADMIN) ====================
  // CORRECTION: Utiliser getAllCommissions au lieu de getManagerCommissions

  @Get('manager/commissions/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Commissions du manager' })
  @ApiParam({ name: 'managerId', description: 'ID du profil manager' })
  @ApiResponse({ status: 200, description: 'Commissions du manager' })
  async getManagerCommissions(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserType,
    @Query('period') period?: string,
  ): Promise<any> {
    // ✅ Vérifier que managerId est fourni
    if (!managerId) {
      throw new BadRequestException('managerId est requis');
    }

    let targetManagerId = managerId;
    if (user.role === UserRole.MANAGER) {
      if (!user.managerProfileId) {
        throw new BadRequestException(
          'managerProfileId est manquant dans le token',
        );
      }
      targetManagerId = user.managerProfileId;
    }

    // CORRECTION: Appeler getAllCommissions avec le managerId et l'utilisateur
    // Le paramètre period n'est pas utilisé dans getAllCommissions actuellement,
    // mais on peut l'ignorer ou l'ajouter à la méthode si nécessaire
    return this.analyticsService.getAllCommissions(targetManagerId, user);
  }

  // ==================== ALL COMMISSIONS (ADMIN ONLY) ====================

  @Get('commissions')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Toutes les commissions (admin)' })
  @ApiQuery({
    name: 'managerId',
    required: false,
    description: 'Filtrer par manager',
  })
  @ApiResponse({ status: 200, description: 'Liste des commissions' })
  async getAllCommissions(
    @Query('managerId') managerId?: string,
    @CurrentUser() user?: CurrentUserType,
  ): Promise<any> {
    return this.analyticsService.getAllCommissions(managerId, user);
  }

  // ==================== EXPORT MANAGER DATA (MANAGER + ADMIN) ====================

  @Post('manager/export/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les exports en double",
    required: true,
  })
  @ApiOperation({ summary: 'Exporter les données du manager (PDF/CSV)' })
  @ApiParam({ name: 'managerId', description: 'ID du profil manager' })
  @ApiQuery({
    name: 'format',
    required: true,
    enum: ['PDF', 'CSV'],
    description: "Format d'export",
  })
  @ApiQuery({ name: 'from', required: false, description: 'Date de début' })
  @ApiQuery({ name: 'to', required: false, description: 'Date de fin' })
  @ApiResponse({ status: 200, description: "ID du job d'export" })
  async exportManagerData(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserType,
    @Query('format') format: 'PDF' | 'CSV',
    @IdempotencyKey() idempotencyKey: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<{ jobId: string }> {
    // Si c'est un MANAGER, utiliser son propre managerProfileId
    let targetManagerId = managerId;
    if (user.role === UserRole.MANAGER) {
      targetManagerId = user.managerProfileId!;
    }

    const period =
      from && to
        ? {
            from: new Date(from),
            to: new Date(to),
          }
        : undefined;

    const jobId = await this.idempotencyService.execute(
      `export-manager-data:${targetManagerId}:${format}:${from ?? 'all'}:${to ?? 'all'}`,
      idempotencyKey,
      () =>
        this.analyticsService.exportManagerData(
          targetManagerId,
          user,
          format,
          period,
        ),
    );
    return { jobId };
  }

  // ==================== MANAGER DASHBOARD COMPARISON (MANAGER + ADMIN) ====================

  @Get('manager/comparison/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Dashboard manager avec comparaison période précédente',
    description:
      'Retourne les métriques courantes et la période précédente comparable. ' +
      'Passer `interval` (day|week|month|year) OU `from`+`to` libres. ' +
      'Si les deux sont fournis, from/to a la priorité. Défaut : mois courant.',
  })
  @ApiParam({ name: 'managerId', description: 'ID du profil manager' })
  @ApiQuery({
    name: 'interval',
    required: false,
    enum: ['day', 'week', 'month', 'year'],
    description: 'Intervalle fixe',
  })
  @ApiQuery({
    name: 'from',
    required: false,
    description: 'Début période libre (ISO 8601)',
  })
  @ApiQuery({
    name: 'to',
    required: false,
    description: 'Fin période libre (ISO 8601)',
  })
  @ApiResponse({
    status: 200,
    description: 'Métriques avec comparaison période précédente',
    schema: { type: 'object' },
  })
  async getManagerDashboardComparison(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserType,
    @Query('interval') interval?: analyticsPeriodHelper.FixedInterval,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<analyticsPeriodHelper.ManagerDashboardComparison> {
    // Si c'est un MANAGER, utiliser son propre managerProfileId
    let targetManagerId = managerId;
    if (user.role === UserRole.MANAGER) {
      targetManagerId = user.managerProfileId!;
    }

    return this.analyticsService.getManagerDashboardWithComparison(
      targetManagerId,
      user,
      {
        interval,
        from: from ? new Date(from) : undefined,
        to: to ? new Date(to) : undefined,
      },
    );
  }
}
