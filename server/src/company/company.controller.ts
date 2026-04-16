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
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiConsumes,
} from '@nestjs/swagger';
import { CompanyService } from './company.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import {
  UpdateCompanyDto,
  UpdateCompanyStatusDto,
} from './dto/update-company.dto';
import { CompanyQueryDto } from './dto/company-query.dto';
import {
  CompanyResponseDto,
  CompanyListResponseDto,
  CompanyStatsDto,
} from './dto/company-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Companies')
@Controller('companies')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post()
  @ApiOperation({ summary: 'Créer une société (MANAGER uniquement)' })
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async create(
    @Body() createDto: CreateCompanyDto,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<CompanyResponseDto> {
    return this.companyService.create(createDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Liste des sociétés' })
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async findAll(
    @Query() query: CompanyQueryDto,
  ): Promise<CompanyListResponseDto> {
    return this.companyService.findAll(query);
  }

  @Get('my-company')
  @ApiOperation({ summary: 'Ma société (MANAGER)' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async findMyCompany(
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<CompanyResponseDto> {
    const company = await this.companyService.findByUserId(req.user.id);
    if (!company) {
      throw new ForbiddenException('Aucune société trouvée pour ce manager');
    }
    return company;
  }

  @Get('my-stats')
  @ApiOperation({ summary: 'Statistiques de ma société (MANAGER)' })
  @Roles(UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async getMyStats(
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<CompanyStatsDto> {
    const company = await this.companyService.findByUserId(req.user.id);
    if (!company) {
      throw new ForbiddenException('Aucune société trouvée');
    }
    return this.companyService.getStats(company.id);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détail d'une société" })
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async findOne(
    @Param('id') id: string,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<CompanyResponseDto> {
    const company = await this.companyService.findOne(id);
    // Manager ne peut voir que sa propre société
    if (req.user.role === UserRole.MANAGER && company.userId !== req.user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }
    return company;
  }

  @Get(':id/stats')
  @ApiOperation({ summary: "Statistiques d'une société" })
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async getStats(
    @Param('id') id: string,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<CompanyStatsDto> {
    const company = await this.companyService.findOne(id);
    if (req.user.role === UserRole.MANAGER && company.userId !== req.user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }
    return this.companyService.getStats(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Mettre à jour une société' })
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateCompanyDto,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<CompanyResponseDto> {
    return this.companyService.update(
      id,
      updateDto,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Vérifier une société (ADMIN uniquement)' })
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdateCompanyStatusDto,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<CompanyResponseDto> {
    return this.companyService.updateStatus(id, statusDto, req.user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer une société' })
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseGuards(RolesGuard)
  async remove(
    @Param('id') id: string,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<{ message: string }> {
    await this.companyService.remove(id, req.user.id, req.user.role);
    return { message: 'Société supprimée avec succès' };
  }

  @Post(':id/logo')
  @ApiOperation({ summary: 'Uploader un logo' })
  @ApiConsumes('multipart/form-data')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseGuards(RolesGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadLogo(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Request() req: { user: { id: string; role: UserRole } },
  ): Promise<{ logoUrl: string; publicId: string }> {
    return this.companyService.uploadLogo(id, file, req.user.id, req.user.role);
  }
}
