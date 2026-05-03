import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiConsumes,
} from '@nestjs/swagger';
import { CompanyService } from './company.service';
import {
  CreateCompanyDto,
  UpdateCompanyDto,
  UpdateCompanyStatusDto,
  CompanyQueryDto,
  CompanyResponseDto,
  CompanyListResponseDto,
  CompanyStatsDto,
} from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import type { CurrentUser as CurrentUserType } from '@/interfaces/current-user.interface';
import { Public } from '@/common/decorators/public.decorator';

// ============================================================================
// COMPANY CONTROLLER
//
// Routes et accès :
//
// MANAGER uniquement :
//   POST /companies                         → créer sa company
//   GET  /companies/my-company              → sa propre company
//   GET  /companies/my-company/stats        → ses statistiques
//   PATCH /companies/my-company             → modifier sa company
//   PATCH /companies/my-company/deactivate  → désactiver sa company (cascade produits, PAS son compte)
//   POST /companies/my-company/logo         → uploader son logo
//
// ADMIN uniquement :
//   GET  /companies                         → liste toutes les companies
//   GET  /companies/:id                     → détail d'une company
//   GET  /companies/:id/stats               → stats d'une company
//   PATCH /companies/:id                    → modifier n'importe quelle company
//   PATCH /companies/:id/status             → isVerified uniquement
//   PATCH /companies/:id/activate           → réactiver company + manager + produits
//   PATCH /companies/:id/deactivate         → désactiver company + manager + produits (cascade complète)
//   DELETE /companies/:id                   → supprimer définitivement
//   POST /companies/:id/logo                → uploader logo pour n'importe quelle company
//
// Note : SelfDeactivationGuard NE s'applique PAS sur deactivateMyCompany
// car le manager désactive SA company, pas son propre compte utilisateur.
// ============================================================================

@ApiTags('Companies')
@Controller('companies')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  // ==========================================================================
  // ROUTES MANAGER — doivent être avant :id pour éviter conflits de routing
  // ==========================================================================

  // company.controller.ts - AJOUTER
  @Public()
  @Get('slug/:slug')
  @ApiOperation({ summary: 'Récupérer une société par slug (public)' })
  async findBySlug(@Param('slug') slug: string): Promise<CompanyResponseDto> {
    const profile = await this.companyService.findBySlug(slug);
    if (!profile) throw new NotFoundException('Société non trouvée');
    return profile;
  }

  @Post()
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Créer sa société — MANAGER uniquement' })
  async create(
    @Body() createDto: CreateCompanyDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<CompanyResponseDto> {
    return this.companyService.create(createDto, user.id, user.role);
  }

  @Get('my-company')
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Ma société — MANAGER' })
  async findMyCompany(
    @CurrentUser() user: CurrentUserType,
  ): Promise<CompanyResponseDto> {
    const company = await this.companyService.findByUserId(user.id);
    if (!company)
      throw new NotFoundException('Aucune société trouvée pour ce manager');
    return company;
  }

  @Get('my-company/stats')
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Statistiques de ma société — MANAGER' })
  async getMyStats(
    @CurrentUser() user: CurrentUserType,
  ): Promise<CompanyStatsDto> {
    const company = await this.companyService.findByUserId(user.id);
    if (!company) throw new NotFoundException('Aucune société trouvée');
    return this.companyService.getStats(company.id);
  }

  @Patch('my-company')
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Modifier ma société — MANAGER' })
  async updateMyCompany(
    @Body() updateDto: UpdateCompanyDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<CompanyResponseDto> {
    const company = await this.companyService.findByUserId(user.id);
    if (!company) throw new NotFoundException('Aucune société trouvée');
    return this.companyService.update(
      company.id,
      updateDto,
      user.id,
      user.role,
    );
  }

  @Patch('my-company/deactivate')
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  // Pas de SelfDeactivationGuard ici — le manager désactive sa COMPANY, pas son compte utilisateur
  @ApiOperation({
    summary: 'Désactiver ma société et mes produits — MANAGER (compte intact)',
  })
  async deactivateMyCompany(
    @Body() body: { reason?: string },
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ message: string; productsDeactivated: number }> {
    const result = await this.companyService.deactivateCompanyByManager(
      user.id,
      body.reason,
    );
    return {
      message: 'Société désactivée avec succès',
      productsDeactivated: result.productsDeactivated,
    };
  }

  @Post('my-company/logo')
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Uploader mon logo — MANAGER' })
  async uploadMyLogo(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ logoUrl: string; publicId: string }> {
    const company = await this.companyService.findByUserId(user.id);
    if (!company) throw new NotFoundException('Aucune société trouvée');
    return this.companyService.uploadLogo(company.id, file, user.id, user.role);
  }

  // ==========================================================================
  // ROUTES ADMIN
  // ==========================================================================

  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Liste de toutes les sociétés — ADMIN' })
  async findAll(
    @Query() query: CompanyQueryDto,
  ): Promise<CompanyListResponseDto> {
    return this.companyService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Détail d'une société — ADMIN" })
  async findOne(@Param('id') id: string): Promise<CompanyResponseDto> {
    return this.companyService.findOne(id);
  }

  @Get(':id/stats')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Statistiques d'une société — ADMIN" })
  async getStats(@Param('id') id: string): Promise<CompanyStatsDto> {
    return this.companyService.getStats(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Modifier n'importe quelle société — ADMIN" })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateCompanyDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<CompanyResponseDto> {
    return this.companyService.update(id, updateDto, user.id, user.role);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Mettre à jour isVerified — ADMIN uniquement' })
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdateCompanyStatusDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<CompanyResponseDto> {
    return this.companyService.updateStatus(id, statusDto, user.id);
  }

  @Patch(':id/activate')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Réactiver une société + manager + produits — ADMIN',
  })
  async activateCompany(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ message: string; productsReactivated: number }> {
    const result = await this.companyService.reactivateCompany(id, user.id);
    return {
      message: 'Société réactivée avec succès',
      productsReactivated: result.productsReactivated,
    };
  }

  @Patch(':id/deactivate')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Désactiver une société + manager + produits en cascade — ADMIN',
  })
  async deactivateCompany(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ message: string; productsDeactivated: number }> {
    const result = await this.companyService.deactivateCompanyByAdmin(
      id,
      user.id,
      body.reason,
    );
    return {
      message: 'Société désactivée avec succès',
      productsDeactivated: result.productsDeactivated,
    };
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Supprimer une société définitivement — ADMIN' })
  async remove(@Param('id') id: string): Promise<{ message: string }> {
    await this.companyService.remove(id);
    return { message: 'Société supprimée avec succès' };
  }

  @Post(':id/logo')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: "Uploader un logo pour n'importe quelle société — ADMIN",
  })
  async uploadLogo(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: CurrentUserType,
  ): Promise<{ logoUrl: string; publicId: string }> {
    return this.companyService.uploadLogo(id, file, user.id, user.role);
  }
}
