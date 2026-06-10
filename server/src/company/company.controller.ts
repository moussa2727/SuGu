// ============================================================================
// COMPANY CONTROLLER
// Note: SelfDeactivationGuard does NOT apply on deactivateMyCompany because the
// manager is deactivating their COMPANY, not their own user account.
// ============================================================================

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
  ApiHeader,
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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import type { CurrentUser as CurrentUserType } from '../interfaces/current-user.interface';
import { Public } from '../common/decorators/public.decorator';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { IdempotencyService } from '@/common/services/idempotency.service';

@ApiTags('Companies')
@Controller('companies')
@UseGuards(JwtAuthGuard, RolesGuard) // Ordre explicite: JWT d'abord, puis Rôles
@ApiBearerAuth()
export class CompanyController {
  constructor(
    private readonly companyService: CompanyService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ==========================================================================
  // PUBLIC ROUTES — must come before :id param routes to avoid conflicts
  // ==========================================================================

  /**
   * Public company lookup by slug.
   * Visibility rule enforced in service: inactive companies return null → 404.
   *
   * NOTE: @Public() works only when JwtAuthGuard reads the IS_PUBLIC_KEY
   * metadata and skips JWT verification for marked routes.
   */
  @Public()
  @Get('slug/:slug')
  @ApiOperation({ summary: 'Récupérer une société par slug (public)' })
  async findBySlug(@Param('slug') slug: string): Promise<CompanyResponseDto> {
    const profile = await this.companyService.findBySlug(slug);
    if (!profile) throw new NotFoundException('Société non trouvée');
    return profile;
  }

  // ==========================================================================
  // MANAGER ROUTES — must be before :id to avoid routing conflicts
  // ==========================================================================

  @Post()
  @Roles(UserRole.MANAGER)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Créer sa société — MANAGER uniquement' })
  async create(
    @Body() createDto: CreateCompanyDto,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CompanyResponseDto> {
    return this.idempotencyService.execute(
      `create-company:${user.id}`,
      idempotencyKey,
      () => this.companyService.create(createDto, user.id, user.role),
    );
  }

  @Get('my-company')
  @Roles(UserRole.MANAGER)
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
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les doubles mises à jour",
    required: true,
  })
  @ApiOperation({ summary: 'Modifier ma société — MANAGER' })
  async updateMyCompany(
    @Body() updateDto: UpdateCompanyDto,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CompanyResponseDto> {
    const company = await this.companyService.findByUserId(user.id);
    if (!company) throw new NotFoundException('Aucune société trouvée');

    return this.idempotencyService.execute(
      `update-company:${company.id}:${JSON.stringify(updateDto)}`,
      idempotencyKey,
      () =>
        this.companyService.update(company.id, updateDto, user.id, user.role),
    );
  }

  @Patch('my-company/deactivate')
  @Roles(UserRole.MANAGER)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  // No SelfDeactivationGuard — manager deactivates their COMPANY, not their user account
  @ApiOperation({
    summary: 'Désactiver ma société et mes produits — MANAGER (compte intact)',
  })
  async deactivateMyCompany(
    @Body() body: { reason?: string },
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ message: string; productsDeactivated: number }> {
    const result = await this.idempotencyService.execute(
      `deactivate-my-company:${user.id}`,
      idempotencyKey,
      () =>
        this.companyService.deactivateCompanyByManager(user.id, body.reason),
    );
    return {
      message: 'Société désactivée avec succès',
      productsDeactivated: result.productsDeactivated,
    };
  }

  @Post('my-company/logo')
  @Roles(UserRole.MANAGER)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les uploads multiples",
    required: true,
  })
  @ApiOperation({ summary: 'Uploader mon logo — MANAGER' })
  async uploadMyLogo(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ logoUrl: string; publicId: string }> {
    const company = await this.companyService.findByUserId(user.id);
    if (!company) throw new NotFoundException('Aucune société trouvée');

    return this.idempotencyService.execute(
      `upload-logo:${company.id}`,
      idempotencyKey,
      () =>
        this.companyService.uploadLogo(company.id, file, user.id, user.role),
    );
  }

  // ==========================================================================
  // ADMIN ROUTES
  // ==========================================================================

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Liste de toutes les sociétés — ADMIN' })
  async findAll(
    @Query() query: CompanyQueryDto,
  ): Promise<CompanyListResponseDto> {
    return this.companyService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Détail d'une société — ADMIN" })
  async findOne(@Param('id') id: string): Promise<CompanyResponseDto> {
    return this.companyService.findOne(id);
  }

  @Get(':id/stats')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Statistiques d'une société — ADMIN" })
  async getStats(@Param('id') id: string): Promise<CompanyStatsDto> {
    return this.companyService.getStats(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les doubles mises à jour",
    required: true,
  })
  @ApiOperation({ summary: "Modifier n'importe quelle société — ADMIN" })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateCompanyDto,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CompanyResponseDto> {
    return this.idempotencyService.execute(
      `admin-update-company:${id}:${JSON.stringify(updateDto)}`,
      idempotencyKey,
      () => this.companyService.update(id, updateDto, user.id, user.role),
    );
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Mettre à jour isVerified — ADMIN uniquement' })
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdateCompanyStatusDto,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<CompanyResponseDto> {
    return this.idempotencyService.execute(
      `update-company-status:${id}`,
      idempotencyKey,
      () => this.companyService.updateStatus(id, statusDto, user.id),
    );
  }

  @Patch(':id/activate')
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({
    summary: 'Réactiver une société + manager + produits — ADMIN',
  })
  async activateCompany(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ message: string; productsReactivated: number }> {
    const result = await this.idempotencyService.execute(
      `activate-company:${id}`,
      idempotencyKey,
      () => this.companyService.reactivateCompany(id, user.id),
    );
    return {
      message: 'Société réactivée avec succès',
      productsReactivated: result.productsReactivated,
    };
  }

  @Patch(':id/deactivate')
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({
    summary: 'Désactiver une société + manager + produits en cascade — ADMIN',
  })
  async deactivateCompany(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ message: string; productsDeactivated: number }> {
    const result = await this.idempotencyService.execute(
      `deactivate-company:${id}`,
      idempotencyKey,
      () =>
        this.companyService.deactivateCompanyByAdmin(id, user.id, body.reason),
    );
    return {
      message: 'Société désactivée avec succès',
      productsDeactivated: result.productsDeactivated,
    };
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les suppressions multiples",
    required: true,
  })
  @ApiOperation({ summary: 'Supprimer une société définitivement — ADMIN' })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ message: string }> {
    await this.idempotencyService.execute(
      `delete-company:${id}`,
      idempotencyKey,
      () => this.companyService.remove(id, user.id),
    );
    return { message: 'Société supprimée avec succès' };
  }

  @Post(':id/logo')
  @Roles(UserRole.ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les uploads multiples",
    required: true,
  })
  @ApiOperation({
    summary: "Uploader un logo pour n'importe quelle société — ADMIN",
  })
  async uploadLogo(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: CurrentUserType,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ logoUrl: string; publicId: string }> {
    return this.idempotencyService.execute(
      `admin-upload-logo:${id}`,
      idempotencyKey,
      () => this.companyService.uploadLogo(id, file, user.id, user.role),
    );
  }
}
