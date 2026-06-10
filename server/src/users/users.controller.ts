// ============================================================================
// USERS CONTROLLER
// ============================================================================

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  HttpStatus,
  HttpCode,
  BadRequestException,
  ForbiddenException,
  ParseIntPipe,
  DefaultValuePipe,
  NotFoundException,
  Res,
  UploadedFile,
  UseInterceptors,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import type express from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';

// Guards et décorateurs
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { SelfDeactivationGuard } from '@/common/guards/self-deactivation.guard';

// Types
import type { CurrentUser as CurrentUserType } from '@/interfaces/current-user.interface';
import { UserRole } from '@prisma/client';

// DTOs
import {
  CreateUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
  UserResponseDto,
  UsersListResponseDto,
  UpdateProfileDto,
  UpdateRoleDto,
  AdminUpdateUserDto,
  UserQueryDto,
  UserStatsResponseDto,
  UserSearchResultDto,
  BulkUserOperationDto,
} from './dto';

// Services
import { UsersService } from './users.service';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('users')
@Controller('')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ==========================================================================
  // SECTION 1: ROUTES PUBLIQUES (accessibles sans authentification)
  // ==========================================================================

  @Public()
  @Post('auth/register')
  @ApiOperation({ summary: "Inscription d'un nouvel utilisateur (public)" })
  @ApiResponse({ status: 201, description: 'Utilisateur créé avec succès' })
  @ApiResponse({ status: 409, description: 'Email déjà utilisé' })
  async register(
    @Body() createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    return this.usersService.register(createUserDto);
  }

  @Public()
  @Post('auth/check-email')
  @ApiOperation({ summary: 'Vérifier si un email est disponible (public)' })
  @ApiResponse({ status: 200 })
  async checkEmail(
    @Body('email') email: string,
  ): Promise<{ available: boolean }> {
    const available = await this.usersService.isEmailAvailable(email);
    return { available };
  }

  @Public()
  @Post('auth/check-phone')
  @ApiOperation({ summary: 'Vérifier si un téléphone est disponible (public)' })
  @ApiResponse({ status: 200 })
  async checkPhone(
    @Body('phone') phone: string,
  ): Promise<{ available: boolean }> {
    const available = await this.usersService.isPhoneAvailable(phone);
    return { available };
  }

  // ==========================================================================
  // SECTION 2: ROUTES USER (utilisateur connecté)
  // ==========================================================================

  @Get('user/profile')
  @ApiOperation({ summary: 'Récupérer son propre profil' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async getProfile(
    @CurrentUser() user: CurrentUserType,
  ): Promise<UserResponseDto> {
    const foundUser = await this.usersService.findById(user.id);
    if (!foundUser) {
      throw new NotFoundException('Utilisateur non trouvé');
    }
    return this.usersService.toResponseDto(foundUser);
  }

  @Patch('user/profile')
  @ApiOperation({ summary: 'Mettre à jour son propre profil' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateProfile(
    @CurrentUser() user: CurrentUserType,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.usersService.update(user.id, updateUserDto, user.role);
  }

  @Patch('user/password')
  @ApiOperation({ summary: 'Changer son mot de passe' })
  @ApiResponse({ status: 200 })
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: CurrentUserType,
    @Body('oldPassword') oldPassword: string,
    @Body('newPassword') newPassword: string,
  ): Promise<{ message: string }> {
    await this.usersService.changePassword(user.id, oldPassword, newPassword);
    return { message: 'Mot de passe changé avec succès' };
  }

  @Delete('user/account')
  @ApiOperation({ summary: 'Supprimer son propre compte' })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteOwnAccount(@CurrentUser() user: CurrentUserType): Promise<void> {
    await this.usersService.selfDelete(user.id);
  }

  @Get('user/sessions')
  @ApiOperation({ summary: 'Liste des sessions actives' })
  @ApiResponse({ status: 200 })
  async getMySessions(@CurrentUser() user: CurrentUserType) {
    return this.usersService.getUserSessions(user.id);
  }

  @Delete('user/sessions/:sessionId')
  @ApiOperation({ summary: 'Révoquer une session spécifique' })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeSession(
    @CurrentUser() user: CurrentUserType,
    @Param('sessionId') sessionId: string,
  ): Promise<void> {
    await this.usersService.revokeSession(user.id, sessionId);
  }

  @Delete('user/sessions/all')
  @ApiOperation({ summary: 'Révoquer toutes les sessions sauf la courante' })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeAllOtherSessions(
    @CurrentUser() user: CurrentUserType,
  ): Promise<void> {
    await this.usersService.revokeAllOtherSessions(user.id);
  }

  @Get('user/activity')
  @ApiOperation({ summary: "Historique d'activité de l'utilisateur" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200 })
  async getMyActivity(
    @CurrentUser() user: CurrentUserType,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.usersService.getUserActivity(user.id, page, limit);
  }

  // ==========================================================================
  // SECTION 3: ROUTES ADMIN (nécessite ADMIN uniquement)
  // ==========================================================================

  // In users.controller.ts
  @Post('admin/users')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Créer un utilisateur (ADMIN)' })
  @ApiResponse({ status: 201, type: UserResponseDto })
  @ApiResponse({ status: 409, description: 'Email ou téléphone déjà utilisé' })
  async createUser(
    @Body() createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    try {
      return await this.usersService.createUser(createUserDto);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error; // Already has proper 409 status
      }
      console.log(`Failed to create user: ${error}`);
      throw new InternalServerErrorException('Erreur lors de la création');
    }
  }

  @Get('admin/users')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Liste tous les utilisateurs (ADMIN)' })
  @ApiResponse({ status: 200, type: UsersListResponseDto })
  async findAllUsers(
    @Query() query: UserQueryDto,
  ): Promise<UsersListResponseDto> {
    return this.usersService.findAll(query);
  }

  @Get('admin/users/statistics')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Statistiques des utilisateurs (ADMIN)' })
  @ApiResponse({ status: 200, type: UserStatsResponseDto })
  async getStatistics(): Promise<UserStatsResponseDto> {
    return this.usersService.getStatistics();
  }

  @Get('admin/users/search')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Recherche d'utilisateurs (ADMIN)" })
  @ApiQuery({ name: 'q', required: true, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, type: [UserSearchResultDto] })
  async searchUsers(
    @Query('q') query: string,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ): Promise<UserSearchResultDto[]> {
    if (!query || query.length < 2) {
      return [];
    }
    return this.usersService.search(query, limit);
  }

  @Get('admin/users/export/csv')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Exporter les utilisateurs en CSV (ADMIN)' })
  @ApiResponse({ status: 200 })
  async exportUsersToCsv(@Res() res: express.Response): Promise<void> {
    const csv = await this.usersService.exportToCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
    res.send(csv);
  }

  @Get('admin/users/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Récupérer un utilisateur par ID (ADMIN)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async findUserById(@Param('id') id: string): Promise<UserResponseDto> {
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé`);
    }
    return this.usersService.toResponseDto(user);
  }

  @Get('admin/users/email/:email')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Récupérer un utilisateur par email (ADMIN)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async findUserByEmail(
    @Param('email') email: string,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new NotFoundException(
        `Utilisateur avec l'email ${email} non trouvé`,
      );
    }
    return this.usersService.toResponseDto(user);
  }

  @Patch('admin/users/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mettre à jour un utilisateur (ADMIN)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: AdminUpdateUserDto,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<UserResponseDto> {
    if (id === admin.id) {
      throw new ForbiddenException(
        'Utilisez PATCH /admin/profile pour modifier votre propre profil',
      );
    }
    return this.usersService.updateByAdmin(id, updateUserDto, admin.id);
  }

  @Patch('admin/profile')
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiOperation({ summary: 'Mettre à jour son propre profil admin (ADMIN)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateAdminProfile(
    @CurrentUser() user: CurrentUserType,
    @Body() dto: UpdateProfileDto,
    @UploadedFile() avatar?: Express.Multer.File,
  ): Promise<UserResponseDto> {
    return this.usersService.updateAdminProfile(user.id, dto, avatar);
  }

  @Patch('admin/users/:id/status')
  @Roles(UserRole.ADMIN)
  @UseGuards(SelfDeactivationGuard)
  @ApiOperation({ summary: 'Activer/désactiver un utilisateur (ADMIN)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateUserStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateUserStatusDto,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<UserResponseDto> {
    return this.usersService.updateStatus(id, updateStatusDto, admin.id);
  }

  @Patch('admin/users/:id/role')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Changer le rôle d'un utilisateur (ADMIN)" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateUserRole(
    @Param('id') id: string,
    @Body() updateRoleDto: UpdateRoleDto,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<UserResponseDto> {
    return this.usersService.updateRole(id, updateRoleDto, admin.id);
  }

  @Post('admin/users/:id/suspend')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Suspendre temporairement un utilisateur (ADMIN)' })
  @ApiResponse({ status: 200 })
  async suspendUser(
    @Param('id') id: string,
    @Body('until') until: string,
    @Body('reason') reason: string,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<UserResponseDto> {
    if (!until) {
      throw new BadRequestException('La date de fin de suspension est requise');
    }
    return this.usersService.suspendUser(id, new Date(until), reason, admin.id);
  }

  @Post('admin/users/:id/unsuspend')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Lever la suspension d'un utilisateur (ADMIN)" })
  @ApiResponse({ status: 200 })
  async unsuspendUser(@Param('id') id: string): Promise<UserResponseDto> {
    return this.usersService.unsuspendUser(id);
  }

  @Delete('admin/users/:id')
  @Roles(UserRole.ADMIN)
  @UseGuards(SelfDeactivationGuard)
  @ApiOperation({ summary: 'Supprimer un utilisateur (ADMIN)' })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeUser(
    @Param('id') id: string,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<void> {
    await this.usersService.remove(id, admin.id);
  }

  @Post('admin/users/bulk/activate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Activation massive d'utilisateurs (ADMIN)" })
  @ApiResponse({ status: 200 })
  async bulkActivate(
    @Body() dto: BulkUserOperationDto,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<{ count: number; message: string }> {
    const count = await this.usersService.bulkActivate(dto.userIds, admin.id);
    return { count, message: `${count} utilisateur(s) activé(s)` };
  }

  @Post('admin/users/bulk/deactivate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Désactivation massive d'utilisateurs (ADMIN)" })
  @ApiResponse({ status: 200 })
  async bulkDeactivate(
    @Body() dto: BulkUserOperationDto,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<{ count: number; message: string }> {
    const count = await this.usersService.bulkDeactivate(dto.userIds, admin.id);
    return { count, message: `${count} utilisateur(s) désactivé(s)` };
  }

  @Get('admin/users/:id/sessions')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Liste des sessions d'un utilisateur (ADMIN)" })
  @ApiResponse({ status: 200 })
  async getUserSessions(@Param('id') id: string) {
    return this.usersService.getUserSessions(id);
  }

  @Delete('admin/users/:id/sessions/all')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: "Révoquer toutes les sessions d'un utilisateur (ADMIN)",
  })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeAllUserSessions(
    @Param('id') id: string,
    @CurrentUser() admin: CurrentUserType,
  ): Promise<void> {
    await this.usersService.revokeAllUserSessions(id, admin.id);
  }

  @Get('admin/users/:id/activity')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Historique d'activité d'un utilisateur (ADMIN)" })
  @ApiResponse({ status: 200 })
  async getUserActivity(
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.usersService.getUserActivity(id, page, limit);
  }

  @Get('admin/users/:id/export')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: "Exporter les données d'un utilisateur (RGPD - ADMIN)",
  })
  @ApiResponse({ status: 200 })
  async exportUserData(@Param('id') id: string) {
    return this.usersService.exportUserData(id);
  }
}
