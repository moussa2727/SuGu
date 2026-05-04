import { Controller, Get, Query, UseGuards, Param, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import type { CurrentUser as CurrentUserType } from '@/interfaces/current-user.interface';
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
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Statistiques du tableau de bord' })
  @ApiResponse({ status: 200, description: 'Statistiques globales' })
  async getDashboardStats(): Promise<DashboardStats> {
    return this.analyticsService.getDashboardStats();
  }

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

  @Get('managers')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Statistiques des managers' })
  @ApiResponse({ status: 200, description: 'Stats par manager' })
  async getManagerStats() {
    return this.analyticsService.getManagerStats();
  }

  // ==================== MANAGER DASHBOARD ====================

  @Get('manager/dashboard/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Dashboard du manager' })
  @ApiParam({ name: 'managerId', description: 'ID du manager' })
  @ApiResponse({
    status: 200,
    description: 'Dashboard manager',
    schema: { type: 'object' },
  })
  async getManagerDashboard(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserType,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<ManagerDashboardStats> {
    const period =
      from && to
        ? {
            from: new Date(from),
            to: new Date(to),
          }
        : undefined;

    return this.analyticsService.getManagerDashboard(managerId, user, period);
  }

  @Get('manager/revenue/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Calculs clés du manager (CA, panier moyen, conversion)',
  })
  @ApiParam({ name: 'managerId', description: 'ID du manager' })
  @ApiResponse({
    status: 200,
    description: 'Calculs clés',
    schema: { type: 'object' },
  })
  async getRevenueCalculation(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserType,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<RevenueCalculation> {
    const period =
      from && to
        ? {
            from: new Date(from),
            to: new Date(to),
          }
        : undefined;

    return this.analyticsService.getRevenueCalculation(managerId, user, period);
  }

  @Post('manager/export/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Exporter les données du manager (PDF/CSV)' })
  @ApiParam({ name: 'managerId', description: 'ID du manager' })
  @ApiResponse({ status: 200, description: "ID du job d'export" })
  async exportManagerData(
    @Param('managerId') managerId: string,
    @CurrentUser() user: CurrentUserType,
    @Query('format') format: 'PDF' | 'CSV',
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<{ jobId: string }> {
    const period =
      from && to
        ? {
            from: new Date(from),
            to: new Date(to),
          }
        : undefined;

    const jobId = await this.analyticsService.exportManagerData(
      managerId,
      user,
      format,
      period,
    );
    return { jobId };
  }

  @Get('manager/comparison/:managerId')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Dashboard manager avec comparaison période précédente',
    description:
      'Retourne les métriques courantes et la période précédente comparable. ' +
      'Passer `interval` (day|week|month|year) OU `from`+`to` libres. ' +
      'Si les deux sont fournis, from/to a la priorité. Défaut : mois courant.',
  })
  @ApiParam({ name: 'managerId', description: 'ID du manager' })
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
    return this.analyticsService.getManagerDashboardWithComparison(
      managerId,
      user,
      {
        interval,
        from: from ? new Date(from) : undefined,
        to: to ? new Date(to) : undefined,
      },
    );
  }
}
