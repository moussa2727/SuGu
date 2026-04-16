// src/users/users.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { AuditAction, User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UpdateProfileDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersRepository } from './users.repository';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/logger/audit.service';
import { Prisma } from '@prisma/client';
import { MailService } from '../mail/mail.service';
import { ProductsService } from '../products/products.service';
import { RedisService } from '../cache/redis.service';
import { RedisSessionService } from '../cache/redis-session.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly productsService: ProductsService,
    private readonly redisService: RedisService,
    private readonly redisSessionService: RedisSessionService,
  ) {}

  // Add this method to UsersService
  public toResponseDto(user: User): UserResponseDto {
    const responseDto = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName} ${user.lastName}`,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      canLogin:
        user.isActive && (!user.logoutUntil || new Date() >= user.logoutUntil),
      isTemporarilyLoggedOut: user.logoutUntil
        ? new Date() < user.logoutUntil
        : false,
      logoutUntil: user.logoutUntil,
      lastLogout: user.lastLogout,
      lastLogin: user.lastLogin,
      loginCount: user.loginCount,
      logoutCount: user.logoutCount,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return responseDto;
  }

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return this.usersRepository.create(data);
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{
    data: UserResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      this.usersRepository.findAll({ skip, take: limit }),
      this.usersRepository.count(),
    ]);

    return {
      data: users.map((user) => this.toResponseDto(user)),
      total,
      page,
      limit,
    };
  }

  async getStatistics() {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalUsers,
      activeUsers,
      adminUsers,
      clientUsers,
      recentlyCreated,
      recentlyActive,
    ] = await Promise.all([
      this.prisma.user.count({ where: { isDeleted: false } }),
      this.prisma.user.count({ where: { isDeleted: false, isActive: true } }),
      this.prisma.user.count({
        where: { isDeleted: false, role: UserRole.ADMIN },
      }),
      this.prisma.user.count({
        where: { isDeleted: false, role: UserRole.CLIENT },
      }),
      this.prisma.user.count({
        where: { isDeleted: false, createdAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.user.count({
        where: { isDeleted: false, updatedAt: { gte: thirtyDaysAgo } },
      }),
    ]);

    return {
      totalUsers,
      activeUsers,
      inactiveUsers: totalUsers - activeUsers,
      adminUsers,
      clientUsers,
      recentlyCreated,
      recentlyActive,
    };
  }

  async findById(id: string): Promise<User | null> {
    // Essayer le cache d'abord
    const cached = await this.redisService.get(`user:${id}`);
    if (cached) {
      return cached as User;
    }

    const user = await this.usersRepository.findById(id);
    if (user) {
      await this.redisSessionService.cacheUser(id, user);
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    // Essayer le cache d'abord
    const cached = await this.redisService.get(`user:email:${email}`);
    if (cached) {
      return cached as User;
    }

    const user = await this.usersRepository.findByEmail(email);
    if (user) {
      await this.redisSessionService.cacheUserByEmail(email, user);
      await this.redisSessionService.cacheUser(user.id, user);
    }
    return user;
  }

  async findByIdWithPassword(
    userId: string,
  ): Promise<
    | (Omit<
        User,
        | 'managerProfile'
        | 'sessions'
        | 'refreshTokens'
        | 'resetTokens'
        | 'revokedTokens'
        | 'loginHistory'
        | 'reviews'
        | 'orders'
        | 'auditLogs'
        | 'cart'
      > & { password: string })
    | null
  > {
    return this.usersRepository.findByIdWithPassword(userId);
  }

  async findByPhone(phone: string): Promise<User | null> {
    const user = await this.usersRepository.findByPhone(phone);
    if (user) {
      await this.redisSessionService.cacheUser(user.id, user);
      await this.redisSessionService.cacheUserByEmail(user.email, user);
    }
    return user;
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    // Vérifier si l'utilisateur existe
    const existingUser = await this.usersRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé`);
    }

    // Vérifier les conflits d'email
    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      const emailConflict = await this.usersRepository.findByEmail(
        updateUserDto.email,
      );
      if (emailConflict && emailConflict.id !== existingUser.id) {
        throw new ConflictException(
          'Un utilisateur avec cet email existe déjà',
        );
      }
    }

    // Vérifier les conflits de téléphone
    if (updateUserDto.phone && updateUserDto.phone !== existingUser.phone) {
      const phoneConflict = await this.usersRepository.findByPhone(
        updateUserDto.phone,
      );
      if (phoneConflict && phoneConflict.id !== existingUser.id) {
        throw new ConflictException(
          'Un utilisateur avec ce numéro de téléphone existe déjà',
        );
      }
    }

    // Hasher le mot de passe si fourni
    const updateData = { ...updateUserDto };
    if (updateUserDto.password) {
      updateData.password = await bcrypt.hash(
        updateUserDto.password,
        parseInt(this.configService.get<string>('BCRYPT_ROUNDS') || '12'),
      );
    }

    const updatedUser = await this.usersRepository.update(id, updateData);

    // Invalider le cache utilisateur
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(existingUser.email);
    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      await this.redisSessionService.invalidateUserByEmail(updateUserDto.email);
    }

    // Envoyer un email de notification de mise à jour via MailService
    await this.mailService.sendProfileUpdatedEmail(
      updatedUser.email,
      updatedUser.firstName,
    );

    // Logger l'audit
    await this.auditService.logUserAction(id, AuditAction.UPDATE, {
      email: updatedUser.email,
    });

    return this.toResponseDto(updatedUser);
  }

  // Méthode spécifique pour le profil admin (utilisé par /admin/profile)
  async updateAdminProfile(
    id: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    // Convertir UpdateProfileDto vers UpdateUserDto
    const updateUserDto: UpdateUserDto = {
      firstName: updateProfileDto.firstName,
      lastName: updateProfileDto.lastName,
      phone: updateProfileDto.phone,
    };

    // Pour le profil admin, on autorise la mise à jour sans vérifier les conflits
    // car l'utilisateur met à jour son propre profil
    const existingUser = await this.usersRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé`);
    }

    // Pas de vérification de conflit pour le propre profil admin
    // L'utilisateur peut conserver son email et téléphone actuel

    // Hasher le mot de passe si fourni
    const updateData = { ...updateUserDto };
    if (updateUserDto.password) {
      updateData.password = await bcrypt.hash(
        updateUserDto.password,
        parseInt(this.configService.get<string>('BCRYPT_ROUNDS') || '12'),
      );
    }

    const updatedUser = await this.usersRepository.update(id, updateData);

    // Invalider le cache utilisateur
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(existingUser.email);

    // Envoyer un email de notification de mise à jour via MailService
    await this.mailService.sendProfileUpdatedEmail(
      updatedUser.email,
      updatedUser.firstName,
    );

    // Logger l'audit
    await this.auditService.logUserAction(id, AuditAction.UPDATE, {
      email: updatedUser.email,
    });

    return this.toResponseDto(updatedUser);
  }

  async updatePassword(userId: string, newPassword: string): Promise<void> {
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await this.usersRepository.update(userId, { password: hashedPassword });

    // Get user for email and cache invalidation
    const user = await this.usersRepository.findById(userId);
    if (user) {
      await this.mailService.sendPasswordChangedEmail(
        user.email,
        user.firstName,
      );
      // Invalider le cache utilisateur
      await this.redisSessionService.invalidateUser(userId);
      await this.redisSessionService.invalidateUserByEmail(user.email);
    }

    // Logger l'audit
    await this.auditService.logUserAction(userId, AuditAction.UPDATE, {
      action: 'PASSWORD_CHANGED',
    });
  }

  async remove(id: string, currentUserRole: UserRole): Promise<void> {
    // Vérifier si l'utilisateur existe
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé`);
    }

    // Seul un admin peut supprimer un utilisateur
    if (currentUserRole !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Seul un administrateur peut supprimer un utilisateur',
      );
    }

    // Nettoyer les refresh tokens associés à l'utilisateur avant la suppression
    await this.prisma.refreshToken.deleteMany({
      where: { userId: id },
    });

    // Nettoyer les autres relations si nécessaire
    await this.prisma.session.deleteMany({
      where: { userId: id },
    });

    await this.prisma.resetToken.deleteMany({
      where: { userId: id },
    });

    await this.prisma.revokedToken.deleteMany({
      where: { userId: id },
    });

    // Invalider toutes les sessions Redis de l'utilisateur
    await this.redisSessionService.invalidateAllUserSessions(
      id,
      'USER_DELETED',
    );

    // Invalider le cache utilisateur
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(user.email);

    await this.usersRepository.softDelete(id);

    // Logger l'audit
    await this.auditService.logUserAction(id, AuditAction.DELETE, {
      email: user.email,
    });
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdateUserStatusDto,
    adminId?: string,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Interdire de désactiver le compte admin principal
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    if (updateStatusDto.isActive === false && user.email === adminEmail) {
      throw new ForbiddenException(
        'Impossible de désactiver le compte administrateur principal',
      );
    }

    // Interdire de désactiver un compte supprimé
    if (updateStatusDto.isActive === false && user.isDeleted) {
      throw new ForbiddenException(
        'Impossible de désactiver un compte supprimé',
      );
    }

    // Préparer les données de mise à jour
    const updateData: Prisma.UserUpdateInput = {
      isActive: updateStatusDto.isActive,
      logoutUntil: updateStatusDto.logoutUntil
        ? new Date(updateStatusDto.logoutUntil)
        : null,
    };

    // Si désactivation, mettre à jour les champs de désactivation
    if (updateStatusDto.isActive === false && adminId) {
      updateData.deactivatedByAdmin = { connect: { id: adminId } };
      updateData.deactivationReason = updateStatusDto.reason || null;
      updateData.deactivatedAt = new Date();
    }

    // Si réactivation, réinitialiser les champs de désactivation
    if (updateStatusDto.isActive === true) {
      updateData.deactivatedByAdmin = { disconnect: true };
      updateData.deactivationReason = null;
      updateData.deactivatedAt = null;
    }

    const updatedUser = await this.usersRepository.update(id, updateData);

    // Invalider le cache utilisateur
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(user.email);

    // Si désactivation, invalider toutes les sessions actives
    if (updateStatusDto.isActive === false) {
      await this.redisSessionService.invalidateAllUserSessions(
        id,
        'USER_DEACTIVATED',
      );
    }

    // Si c'est un MANAGER qui est désactivé, désactiver tous ses produits
    if (
      updateStatusDto.isActive === false &&
      user.role === UserRole.MANAGER &&
      adminId
    ) {
      try {
        await this.productsService.deactivateManagerProducts(id, adminId);
      } catch (error) {
        // Log l'erreur mais ne pas bloquer la désactivation du manager
        console.error(
          'Erreur lors de la désactivation des produits du manager:',
          error,
        );
      }
    }

    // Si c'est un MANAGER qui est réactivé, réactiver tous ses produits (levée de suspension)
    if (
      updateStatusDto.isActive === true &&
      user.role === UserRole.MANAGER &&
      adminId
    ) {
      try {
        await this.productsService.reactivateManagerProducts(id, adminId);
      } catch (error) {
        // Log l'erreur mais ne pas bloquer la réactivation du manager
        console.error(
          'Erreur lors de la réactivation des produits du manager:',
          error,
        );
      }
    }

    // Logger l'audit
    await this.auditService.logUserAction(id, AuditAction.UPDATE, {
      email: updatedUser.email,
      action: updateStatusDto.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    });

    return this.toResponseDto(updatedUser);
  }
}
