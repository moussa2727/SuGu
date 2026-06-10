// ============================================================================
// USERS SERVICE - Version corrigée avec AppEventsService
// ============================================================================

import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User, UserRole, Prisma, AuditAction } from '@prisma/client';
import { AppEventsService } from '@/common/events/app-events.service';

// Repository
import { UsersRepository } from './users.repository';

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
} from './dto';

// Services externes
import { PrismaService } from '@/database/prisma.service';
import { RedisService } from '@/cache/redis.service';
import { RedisSessionService } from '@/cache/redis-session.service';
import { CloudinaryService } from '@/common/cloudinary/cloudinary.service';
import { MailService } from '@/mail/mail.service';
import { AuditService } from '@/common/logger/audit.service';

// ============================================================================
// SERVICE PRINCIPAL
// ============================================================================

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
    private readonly redisSessionService: RedisSessionService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==========================================================================
  // SECTION 1: MÉTHODES PUBLIQUES
  // ==========================================================================

  /**
   * Convertit un utilisateur en UserResponseDto
   */
  toResponseDto(user: User): UserResponseDto {
    return {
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
      avatarUrl: user.avatarUrl || '',
    };
  }

  /**
   * Inscription d'un nouvel utilisateur
   */
  async register(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    // Vérifier si l'email existe déjà
    const existingEmail = await this.usersRepository.findByEmail(
      createUserDto.email,
    );
    if (existingEmail) {
      throw new ConflictException('Un utilisateur avec cet email existe déjà');
    }

    // Vérifier si le téléphone existe déjà
    const existingPhone = await this.usersRepository.findByPhone(
      createUserDto.phone,
    );
    if (existingPhone) {
      throw new ConflictException(
        'Un utilisateur avec ce téléphone existe déjà',
      );
    }

    // Vérifier si c'est l'email admin
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    const isAdmin = createUserDto.email === adminEmail;

    if (isAdmin) {
      const existingAdmin = await this.usersRepository.findByRole(
        UserRole.ADMIN,
      );
      if (existingAdmin) {
        throw new ConflictException('Un compte administrateur existe déjà');
      }
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      parseInt(this.configService.get<string>('BCRYPT_ROUNDS') || '12', 10),
    );

    const userRole = isAdmin ? UserRole.ADMIN : UserRole.CLIENT;

    const user = await this.usersRepository.create({
      email: createUserDto.email.toLowerCase(),
      password: hashedPassword,
      firstName: createUserDto.firstName,
      lastName: createUserDto.lastName,
      role: userRole,
      phone: createUserDto.phone,
    });

    // Envoyer email de bienvenue
    await this.mailService.sendWelcomeEmail(user.email, user.firstName);

    // Audit log
    await this.auditService.logUserAction(user.id, AuditAction.CREATE, {
      email: user.email,
      action: 'REGISTER',
    });

    this.logger.log(`Nouvel utilisateur inscrit: ${user.email}`);

    return this.toResponseDto(user);
  }

  /**
   * Vérifie si un email est disponible
   */
  async isEmailAvailable(email: string): Promise<boolean> {
    const user = await this.usersRepository.findByEmail(email.toLowerCase());
    return !user;
  }

  /**
   * Vérifie si un téléphone est disponible
   */
  async isPhoneAvailable(phone: string): Promise<boolean> {
    const user = await this.usersRepository.findByPhone(phone);
    return !user;
  }

  /**
   * Récupère un utilisateur par ID
   */
  async findById(id: string): Promise<User | null> {
    const cached = await this.redisService.get<User>(`user:${id}`);
    if (cached) return cached;

    const user = await this.usersRepository.findById(id);
    if (user) {
      await this.redisService.set(`user:${id}`, user, 3600);
    }
    return user;
  }

  /**
   * Récupère un utilisateur par email
   */
  async findByEmail(email: string): Promise<User | null> {
    const cached = await this.redisService.get<User>(
      `user:email:${email.toLowerCase()}`,
    );
    if (cached) return cached;

    const user = await this.usersRepository.findByEmail(email.toLowerCase());
    if (user) {
      await this.redisService.set(
        `user:email:${email.toLowerCase()}`,
        user,
        3600,
      );
    }
    return user;
  }

  // ==========================================================================
  // SECTION 2: MÉTHODES USER (profil utilisateur)
  // ==========================================================================

  /**
   * Met à jour son propre profil
   */
  async update(
    id: string,
    updateUserDto: UpdateUserDto,
    callerRole: UserRole,
  ): Promise<UserResponseDto> {
    // Un admin ne peut pas utiliser cette route pour modifier son profil
    if (callerRole === UserRole.ADMIN) {
      throw new ForbiddenException(
        'Utilisez PATCH /admin/profile pour modifier votre profil admin',
      );
    }

    const existingUser = await this.usersRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException('Utilisateur non trouvé');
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
          'Un utilisateur avec ce téléphone existe déjà',
        );
      }
    }

    // Hasher le mot de passe si fourni
    const updateData: UpdateUserDto = { ...updateUserDto };
    if (updateUserDto.password) {
      updateData.password = await bcrypt.hash(
        updateUserDto.password,
        parseInt(this.configService.get<string>('BCRYPT_ROUNDS') || '12', 10),
      );
    }

    const updatedUser = await this.usersRepository.update(id, updateData);

    // Invalider le cache
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(existingUser.email);
    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      await this.redisSessionService.invalidateUserByEmail(updateUserDto.email);
    }

    // Envoyer email de notification
    await this.mailService.sendProfileUpdatedEmail(
      updatedUser.email,
      updatedUser.firstName,
    );

    // Audit log
    await this.auditService.logUserAction(id, AuditAction.UPDATE, {
      email: updatedUser.email,
      action: 'PROFILE_UPDATE',
    });

    return this.toResponseDto(updatedUser);
  }

  /**
   * Change le mot de passe
   */
  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.usersRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new BadRequestException('Ancien mot de passe incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await this.usersRepository.updatePassword(userId, hashedPassword);

    // Invalider le cache et les sessions
    await this.redisSessionService.invalidateUser(userId);
    await this.redisSessionService.invalidateUserByEmail(user.email);
    await this.redisSessionService.invalidateAllUserSessions(
      userId,
      'PASSWORD_CHANGED',
    );

    // Envoyer email
    await this.mailService.sendPasswordChangedEmail(user.email, user.firstName);

    // Audit log
    await this.auditService.logUserAction(userId, AuditAction.PASSWORD_CHANGE, {
      action: 'PASSWORD_CHANGED',
    });
  }

  /**
   * Supprime son propre compte
   */
  async selfDelete(userId: string): Promise<void> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    await this.usersRepository.hardDelete(userId);

    // Invalider le cache
    await this.redisSessionService.invalidateUser(userId);
    await this.redisSessionService.invalidateUserByEmail(user.email);
    await this.redisSessionService.invalidateAllUserSessions(
      userId,
      'SELF_DELETE',
    );

    // Audit log
    await this.auditService.logUserAction(userId, AuditAction.DELETE, {
      action: 'SELF_DELETE',
    });

    this.logger.log(`Utilisateur supprimé son propre compte: ${user.email}`);
  }

  /**
   * Récupère les sessions actives d'un utilisateur
   */
  async getUserSessions(userId: string) {
    const sessions = await this.prisma.session.findMany({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        sessionId: true,
        lastActivity: true,
        createdAt: true,
        expiresAt: true,
        ipAddress: true,
        userAgent: true,
        deviceInfo: true,
      },
    });
    return sessions;
  }

  /**
   * Révoque une session spécifique
   */
  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.prisma.session.findFirst({
      where: { sessionId, userId, isActive: true },
    });

    if (session) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: 'MANUAL_LOGOUT',
        },
      });
    }
  }

  /**
   * Révoque toutes les autres sessions
   */
  async revokeAllOtherSessions(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, isActive: true },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: 'MANUAL_LOGOUT',
      },
    });
  }

  /**
   * Récupère l'activité d'un utilisateur
   */
  async getUserActivity(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.loginHistory.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { loginAt: 'desc' },
      }),
      this.prisma.loginHistory.count({ where: { userId } }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ==========================================================================
  // SECTION 3: MÉTHODES ADMIN
  // ==========================================================================

  // Dans users.service.ts - createUser method

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    // Normaliser l'email et le téléphone
    const normalizedEmail = createUserDto.email.toLowerCase().trim();
    const normalizedPhone = createUserDto.phone.trim();

    this.logger.debug(
      `Creating user - Email: ${normalizedEmail}, Phone: ${normalizedPhone}`,
    );

    // Vérifier l'email (inclure les comptes soft-deleted pour éviter les conflits)
    const existingEmail =
      await this.usersRepository.findByEmail(normalizedEmail);
    if (existingEmail) {
      this.logger.warn(
        `Email already exists: ${normalizedEmail} (User ID: ${existingEmail.id})`,
      );
      throw new ConflictException('Un utilisateur avec cet email existe déjà');
    }

    // Vérifier le téléphone
    const existingPhone =
      await this.usersRepository.findByPhone(normalizedPhone);
    if (existingPhone) {
      this.logger.warn(
        `Phone already exists: ${normalizedPhone} (User ID: ${existingPhone.id})`,
      );
      throw new ConflictException(
        'Un utilisateur avec ce téléphone existe déjà',
      );
    }

    // Vérifier si c'est l'email admin
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    const isAdmin = normalizedEmail === adminEmail?.toLowerCase();

    if (isAdmin) {
      const existingAdmin = await this.usersRepository.findByRole(
        UserRole.ADMIN,
      );
      if (existingAdmin) {
        throw new ConflictException('Un compte administrateur existe déjà');
      }
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      parseInt(this.configService.get<string>('BCRYPT_ROUNDS') || '12', 10),
    );

    const userRole = isAdmin
      ? UserRole.ADMIN
      : createUserDto.role || UserRole.CLIENT;

    try {
      const user = await this.usersRepository.create({
        email: normalizedEmail,
        password: hashedPassword,
        firstName: createUserDto.firstName.trim(),
        lastName: createUserDto.lastName.trim(),
        role: userRole,
        phone: normalizedPhone,
        isActive: true,
        isDeleted: false,
      });

      this.logger.log(`Admin created user: ${user.email} (${user.role})`);

      // Envoyer email de bienvenue (optionnel)
      await this.mailService
        .sendWelcomeEmail(user.email, user.firstName)
        .catch((err) => {
          this.logger.error(`Failed to send welcome email: ${err.message}`);
        });

      return this.toResponseDto(user);
    } catch (error) {
      // Gérer l'erreur Prisma unique constraint
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = (error.meta?.target as string[]) || [];
        if (target.includes('email')) {
          throw new ConflictException(
            'Un utilisateur avec cet email existe déjà',
          );
        }
        if (target.includes('phone')) {
          throw new ConflictException(
            'Un utilisateur avec ce téléphone existe déjà',
          );
        }
        throw new ConflictException(
          'Un utilisateur avec ces informations existe déjà',
        );
      }
      throw error;
    }
  }
  /**
   * Liste tous les utilisateurs
   */
  async findAll(query: UserQueryDto): Promise<UsersListResponseDto> {
    const {
      page = 1,
      limit = 10,
      role,
      isActive,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = { isDeleted: false };

    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive;
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: data.map((user) => this.toResponseDto(user)),
      total,
      page,
      limit,
    };
  }

  /**
   * Statistiques des utilisateurs
   */
  async getStatistics(): Promise<UserStatsResponseDto> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      total,
      active,
      admin,
      client,
      manager,
      createdLast30Days,
      activeLast30Days,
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
        where: { isDeleted: false, role: UserRole.MANAGER },
      }),
      this.prisma.user.count({
        where: { isDeleted: false, createdAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.user.count({
        where: { isDeleted: false, lastLogin: { gte: thirtyDaysAgo } },
      }),
    ]);

    return {
      total,
      active,
      inactive: total - active,
      admin,
      client,
      manager,
      createdLast30Days,
      activeLast30Days,
    };
  }

  /**
   * Recherche d'utilisateurs
   */
  async search(query: string, limit: number): Promise<UserSearchResultDto[]> {
    const users = await this.prisma.user.findMany({
      where: {
        isDeleted: false,
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          { firstName: { contains: query, mode: 'insensitive' } },
          { lastName: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
        ],
      },
      take: limit,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return users.map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName} ${user.lastName}`,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    }));
  }

  /**
   * Export CSV des utilisateurs
   */
  async exportToCsv(): Promise<string> {
    const users = await this.prisma.user.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        loginCount: true,
        createdAt: true,
        lastLogin: true,
      },
    });

    const headers = [
      'id',
      'email',
      'firstName',
      'lastName',
      'phone',
      'role',
      'isActive',
      'loginCount',
      'createdAt',
      'lastLogin',
    ];
    const rows = users.map((u) => [
      u.id,
      u.email,
      u.firstName,
      u.lastName,
      u.phone,
      u.role,
      u.isActive,
      u.loginCount,
      u.createdAt.toISOString(),
      u.lastLogin?.toISOString() || '',
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  async updateByAdmin(
    id: string,
    updateUserDto: AdminUpdateUserDto,
    adminId: string,
  ): Promise<UserResponseDto> {
    const existingUser = await this.usersRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // EMPÊCHER la modification d'un ADMIN par un autre admin
    if (
      existingUser.role === UserRole.ADMIN &&
      updateUserDto.role !== undefined
    ) {
      throw new ForbiddenException(
        "Impossible de modifier le rôle d'un administrateur",
      );
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 1. Gestion du changement de rôle (PROMOTION / RÉTROGRADATION)
    // ──────────────────────────────────────────────────────────────────────────
    if (updateUserDto.role && updateUserDto.role !== existingUser.role) {
      //  CAS 1 : Promotion CLIENT → MANAGER
      if (
        updateUserDto.role === UserRole.MANAGER &&
        existingUser.role !== UserRole.MANAGER
      ) {
        // Vérifier qu'il n'y a pas déjà un profil manager pour cet utilisateur
        const existingProfile = await this.prisma.managerProfile.findUnique({
          where: { userId: id },
        });

        if (!existingProfile) {
          //  Générer un companySlug unique à partir du nom de l'utilisateur
          const baseSlug = this.generateSlug(
            `${existingUser.firstName} ${existingUser.lastName}`,
          );
          let companySlug = baseSlug;
          let counter = 1;

          // Vérifier l'unicité du slug
          while (
            await this.prisma.managerProfile.findUnique({
              where: { companySlug },
            })
          ) {
            companySlug = `${baseSlug}-${counter}`;
            counter++;
          }

          // Créer le profil manager avec TOUS les champs requis
          await this.prisma.managerProfile.create({
            data: {
              userId: id,
              companyName: `${existingUser.firstName} ${existingUser.lastName}`,
              companySlug: companySlug, //  Obligatoire dans le schéma Prisma
              isActive: true,
              companyIsActive: true,
              companyDescription: null,
              companyLogo: null,
              companyWebsite: null,
              companyPhone: existingUser.phone || null,
              companyEmail: existingUser.email,
              companyAddress: null,
              companyCity: null,
              companyPostalCode: null,
              companyCountry: null,
              companySiret: null,
              companyTva: null,
              companyLegalStatus: null,
              companyRcs: null,
              companyCapital: null,
              companyVatNumber: null,
            },
          });

          this.logger.log(
            `User ${id} promoted from CLIENT to MANAGER by admin ${adminId}`,
          );

          // Audit log
          await this.auditService.logUserAction(adminId, AuditAction.UPDATE, {
            targetUserId: id,
            action: 'PROMOTE_TO_MANAGER',
          });
        }
      }

      //  CAS 2 : Rétrogradation MANAGER → CLIENT
      if (
        existingUser.role === UserRole.MANAGER &&
        updateUserDto.role !== UserRole.MANAGER
      ) {
        // Une raison est obligatoire pour rétrograder un manager
        if (!updateUserDto.reason) {
          throw new BadRequestException(
            'Une raison est requise pour rétrograder un manager',
          );
        }

        // Désactiver la company et tous les produits en cascade
        await this.handleManagerDeactivation(id, adminId, updateUserDto.reason);

        // Supprimer le profil manager
        await this.prisma.managerProfile.delete({
          where: { userId: id },
        });

        this.logger.log(
          `User ${id} demoted from MANAGER to ${updateUserDto.role} by admin ${adminId}`,
        );

        await this.auditService.logUserAction(adminId, AuditAction.UPDATE, {
          targetUserId: id,
          action: 'DEMOTE_FROM_MANAGER',
          reason: updateUserDto.reason,
        });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. Vérifications des conflits (email / téléphone)
    // ──────────────────────────────────────────────────────────────────────────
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

    if (updateUserDto.phone && updateUserDto.phone !== existingUser.phone) {
      const phoneConflict = await this.usersRepository.findByPhone(
        updateUserDto.phone,
      );
      if (phoneConflict && phoneConflict.id !== existingUser.id) {
        throw new ConflictException(
          'Un utilisateur avec ce téléphone existe déjà',
        );
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. Hash du mot de passe si fourni
    // ──────────────────────────────────────────────────────────────────────────
    const updateData: Prisma.UserUpdateInput = {
      firstName: updateUserDto.firstName,
      lastName: updateUserDto.lastName,
      email: updateUserDto.email,
      phone: updateUserDto.phone,
      role: updateUserDto.role,
    };

    // Filtrer les undefined
    Object.keys(updateData).forEach((key) => {
      if (updateData[key as keyof typeof updateData] === undefined) {
        delete updateData[key as keyof typeof updateData];
      }
    });

    if (updateUserDto.password) {
      updateData.password = await bcrypt.hash(
        updateUserDto.password,
        parseInt(this.configService.get<string>('BCRYPT_ROUNDS') || '12', 10),
      );
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. Mise à jour en base
    // ──────────────────────────────────────────────────────────────────────────
    const updatedUser = await this.usersRepository.update(id, updateData);

    // ──────────────────────────────────────────────────────────────────────────
    // 5. Invalidation des caches
    // ──────────────────────────────────────────────────────────────────────────
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(existingUser.email);
    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      await this.redisSessionService.invalidateUserByEmail(updateUserDto.email);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 6. Audit log
    // ──────────────────────────────────────────────────────────────────────────
    const changes = Object.keys(updateUserDto).filter(
      (k) => k !== 'password' && k !== 'reason',
    );
    await this.auditService.logUserAction(adminId, AuditAction.UPDATE, {
      targetUserId: id,
      action: 'ADMIN_UPDATE_USER',
      changes,
    });

    return this.toResponseDto(updatedUser);
  }

  /**
   * Met à jour son propre profil admin
   */
  async updateAdminProfile(
    id: string,
    updateProfileDto: UpdateProfileDto,
    avatarFile?: Express.Multer.File,
  ): Promise<UserResponseDto> {
    const existingUser = await this.usersRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const updateData: Prisma.UserUpdateInput = {};

    if (updateProfileDto.firstName !== undefined) {
      updateData.firstName = updateProfileDto.firstName;
    }
    if (updateProfileDto.lastName !== undefined) {
      updateData.lastName = updateProfileDto.lastName;
    }
    if (updateProfileDto.phone !== undefined) {
      updateData.phone = updateProfileDto.phone;
    }

    if (updateProfileDto.password) {
      updateData.password = await bcrypt.hash(
        updateProfileDto.password,
        parseInt(this.configService.get<string>('BCRYPT_ROUNDS') || '12', 10),
      );
    }

    // Upload de l'avatar sur Cloudinary si un fichier est fourni
    if (avatarFile) {
      // Supprimer l'ancien avatar si existant
      if (existingUser.avatarPublicId) {
        await this.cloudinaryService.deleteFile(existingUser.avatarPublicId);
      }

      const uploaded = await this.cloudinaryService.uploadFile(avatarFile, {
        subFolder: 'profiles',
        publicId: `avatar-${id}`,
        transformations: [
          { width: 400, height: 400, crop: 'fill', gravity: 'face' },
          { quality: 'auto' },
          { fetch_format: 'auto' },
        ],
      });
      updateData.avatarUrl = uploaded.url;
      updateData.avatarPublicId = uploaded.publicId;
    }

    const updatedUser = await this.usersRepository.update(id, updateData);

    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(existingUser.email);

    await this.mailService.sendProfileUpdatedEmail(
      updatedUser.email,
      updatedUser.firstName,
    );

    return this.toResponseDto(updatedUser);
  }

  /**
   * Met à jour le statut d'un utilisateur avec cascade complète
   */
  async updateStatus(
    id: string,
    statusDto: UpdateUserStatusDto,
    adminId: string,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    if (statusDto.isActive === false && user.email === adminEmail) {
      throw new ForbiddenException(
        'Impossible de désactiver le compte administrateur principal',
      );
    }

    const updateData: Prisma.UserUpdateInput = {
      isActive: statusDto.isActive,
      logoutUntil: statusDto.logoutUntil
        ? new Date(statusDto.logoutUntil)
        : null,
    };

    if (statusDto.isActive === false && adminId) {
      updateData.deactivatedByAdmin = { connect: { id: adminId } };
      updateData.deactivationReason = statusDto.reason || null;
      updateData.deactivatedAt = new Date();
    }

    if (statusDto.isActive === true) {
      updateData.deactivatedByAdmin = { disconnect: true };
      updateData.deactivationReason = null;
      updateData.deactivatedAt = null;
    }

    const updatedUser = await this.usersRepository.update(id, updateData);

    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(user.email);

    if (statusDto.isActive === false) {
      await this.redisSessionService.invalidateAllUserSessions(
        id,
        'USER_DEACTIVATED',
      );
    }

    // Gestion de la désactivation en cascade MANAGER → COMPANY → PRODUITS
    if (user.role === UserRole.MANAGER && adminId) {
      if (statusDto.isActive === false) {
        // Désactiver la company et tous ses produits
        await this.handleManagerDeactivation(id, adminId, statusDto.reason);
      } else {
        // Réactiver la company et ses produits
        await this.handleManagerReactivation(id, adminId);
      }
    }

    const metadata: Record<string, Prisma.InputJsonValue> = {
      targetUserId: id,
      action: statusDto.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      cascade: user.role === UserRole.MANAGER,
    };

    if (statusDto.reason) {
      metadata.reason = statusDto.reason;
    }

    await this.auditService.logUserAction(
      adminId,
      AuditAction.STATUS_CHANGE,
      metadata,
    );

    return this.toResponseDto(updatedUser);
  }

  /**
   * Gère la désactivation en cascade d'un manager
   */
  private async handleManagerDeactivation(
    managerUserId: string,
    adminId: string,
    reason?: string,
  ): Promise<void> {
    // Récupérer le profil manager
    const managerProfile = await this.prisma.managerProfile.findUnique({
      where: { userId: managerUserId },
      include: {
        products: {
          select: { id: true, isActive: true },
        },
      },
    });

    if (!managerProfile) return;

    await this.prisma.managerProfile.update({
      where: { userId: managerUserId },
      data: {
        companyIsActive: false,
        companyDeactivatedAt: new Date(),
        companyDeactivatedBy: adminId,
        deactivationReason: reason,
      },
    });

    // Désactiver tous les produits du manager
    const deactivatedProducts = await this.prisma.product.updateMany({
      where: {
        managerProfileId: managerProfile.id,
        isDeleted: false,
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        deactivatedBy: adminId,
        updatedBy: adminId,
      },
    });

    // Logger l'action
    this.logger.log(
      `Manager ${managerUserId} désactivé: ${deactivatedProducts.count} produits désactivés en cascade, company désactivée`,
    );

    //  CORRECTION: utiliser triggeredBy au lieu de managerUserId
    this.appEvents.emitCompany({
      type: 'company:deactivated',
      companyId: managerProfile.id,
      triggeredBy: adminId,
      deactivatedBy: adminId,
      reason: reason,
    });

    // Invalider les caches
    await this.redisService.delPattern('products:list:*');
    await this.redisService.delPattern('companies:list:*');
    await this.redisService.delPattern(`profile:${managerUserId}`);
  }

  /**
   * Gère la réactivation en cascade d'un manager
   */
  private async handleManagerReactivation(
    managerUserId: string,
    adminId: string,
  ): Promise<void> {
    // Récupérer le profil manager
    const managerProfile = await this.prisma.managerProfile.findUnique({
      where: { userId: managerUserId },
    });

    if (!managerProfile) return;

    await this.prisma.managerProfile.update({
      where: { userId: managerUserId },
      data: {
        companyIsActive: true,
        companyDeactivatedAt: null,
        companyDeactivatedBy: null,
        deactivationReason: null,
      },
    });

    // Réactiver uniquement les produits désactivés par cette désactivation
    const reactivatedProducts = await this.prisma.product.updateMany({
      where: {
        managerProfileId: managerProfile.id,
        isDeleted: false,
        isActive: false,
        deactivatedBy: adminId,
      },
      data: {
        isActive: true,
        activatedAt: new Date(),
        deactivatedAt: null,
        deactivatedBy: null,
        updatedBy: adminId,
      },
    });

    // Logger l'action
    this.logger.log(
      `Manager ${managerUserId} réactivé: ${reactivatedProducts.count} produits réactivés en cascade, company réactivée`,
    );

    //  CORRECTION: utiliser triggeredBy au lieu de managerUserId
    this.appEvents.emitCompany({
      type: 'company:reactivated',
      companyId: managerProfile.id,
      triggeredBy: adminId,
      adminId: adminId,
    });

    // Invalider les caches
    await this.redisService.delPattern('products:list:*');
    await this.redisService.delPattern('companies:list:*');
    await this.redisService.delPattern(`profile:${managerUserId}`);
  }

  /**
   * Modifie le rôle d'un utilisateur
   */
  async updateRole(
    id: string,
    updateRoleDto: UpdateRoleDto,
    adminId: string,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException(
        "Impossible de modifier le rôle d'un administrateur",
      );
    }

    if (id === adminId) {
      throw new ForbiddenException('Impossible de modifier votre propre rôle');
    }

    // Rétrogradation MANAGER -> CLIENT
    if (
      user.role === UserRole.MANAGER &&
      updateRoleDto.role === UserRole.CLIENT
    ) {
      if (!updateRoleDto.reason) {
        throw new ForbiddenException(
          'Une raison est requise pour rétrograder un manager',
        );
      }

      const managerProfile = await this.prisma.managerProfile.findUnique({
        where: { userId: id },
      });

      if (managerProfile) {
        await this.prisma.product.updateMany({
          where: { managerProfileId: managerProfile.id, isDeleted: false },
          data: { isDeleted: true, deletedAt: new Date(), isActive: false },
        });

        await this.prisma.managerProfile.delete({ where: { userId: id } });
      }

      await this.auditService.logUserAction(
        adminId,
        AuditAction.STATUS_CHANGE,
        {
          targetUserId: id,
          action: 'DEMOTE_MANAGER',
          reason: updateRoleDto.reason,
        },
      );
    }

    const updatedUser = await this.usersRepository.update(id, {
      role: updateRoleDto.role,
    });

    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(user.email);
    await this.redisSessionService.invalidateAllUserSessions(
      id,
      'ROLE_CHANGED',
    );

    return this.toResponseDto(updatedUser);
  }

  /**
   * Suspension temporaire d'un utilisateur
   */
  async suspendUser(
    id: string,
    until: Date,
    reason: string,
    adminId: string,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Impossible de suspendre un administrateur');
    }

    const updatedUser = await this.usersRepository.update(id, {
      isActive: false,
      logoutUntil: until,
      deactivationReason: reason,
      deactivatedByAdmin: { connect: { id: adminId } },
      deactivatedAt: new Date(),
    });

    await this.redisSessionService.invalidateAllUserSessions(
      id,
      'USER_SUSPENDED',
    );
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(user.email);

    await this.mailService.sendProfileUpdatedEmail(user.email, user.firstName);

    return this.toResponseDto(updatedUser);
  }

  /**
   * Lève la suspension d'un utilisateur
   */
  async unsuspendUser(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const updatedUser = await this.usersRepository.update(id, {
      isActive: true,
      logoutUntil: null,
      deactivationReason: null,
      deactivatedByAdmin: { disconnect: true },
      deactivatedAt: null,
    });

    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(user.email);

    await this.mailService.sendProfileUpdatedEmail(user.email, user.firstName);

    return this.toResponseDto(updatedUser);
  }

  /**
   * Supprime un utilisateur (admin) avec cascade complète
   */
  async remove(id: string, adminId: string): Promise<void> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Si c'est un manager, désactiver ses produits avant suppression
    if (user.role === UserRole.MANAGER) {
      const managerProfile = await this.prisma.managerProfile.findUnique({
        where: { userId: id },
      });

      if (managerProfile) {
        // Marquer tous les produits comme supprimés
        await this.prisma.product.updateMany({
          where: {
            managerProfileId: managerProfile.id,
            isDeleted: false,
          },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
            isActive: false,
            updatedBy: adminId,
          },
        });

        // Supprimer le profil manager
        await this.prisma.managerProfile.delete({
          where: { userId: id },
        });
      }
    }

    await this.prisma.refreshToken.deleteMany({ where: { userId: id } });
    await this.prisma.session.deleteMany({ where: { userId: id } });
    await this.prisma.resetToken.deleteMany({ where: { userId: id } });

    await this.redisSessionService.invalidateAllUserSessions(
      id,
      'USER_DELETED',
    );
    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(user.email);

    await this.usersRepository.softDelete(id);

    // Invalider les caches si manager
    if (user.role === UserRole.MANAGER) {
      await this.redisService.delPattern('products:list:*');
      await this.redisService.delPattern('companies:list:*');
    }

    await this.auditService.logUserAction(adminId, AuditAction.DELETE, {
      targetUserId: id,
      action: 'USER_DELETED',
      role: user.role,
      cascade: user.role === UserRole.MANAGER,
    });

    this.logger.log(
      `Utilisateur supprimé par admin: ${user.email} (${user.role})`,
    );
  }

  /**
   * Activation massive d'utilisateurs
   */
  async bulkActivate(userIds: string[], adminId: string): Promise<number> {
    const count = await this.usersRepository.bulkUpdateStatus(userIds, true);

    for (const id of userIds) {
      await this.redisSessionService.invalidateUser(id);
    }

    await this.auditService.logUserAction(adminId, AuditAction.UPDATE, {
      action: 'BULK_ACTIVATE_USERS',
      count,
    });

    return count;
  }

  /**
   * Désactivation massive d'utilisateurs
   */
  async bulkDeactivate(userIds: string[], adminId: string): Promise<number> {
    const count = await this.usersRepository.bulkUpdateStatus(userIds, false);

    for (const id of userIds) {
      await this.redisSessionService.invalidateAllUserSessions(
        id,
        'BULK_DEACTIVATE',
      );
      await this.redisSessionService.invalidateUser(id);
    }

    await this.auditService.logUserAction(adminId, AuditAction.UPDATE, {
      action: 'BULK_DEACTIVATE_USERS',
      count,
    });

    return count;
  }

  /**
   * Révoque toutes les sessions d'un utilisateur
   */
  async revokeAllUserSessions(userId: string, adminId: string): Promise<void> {
    await this.redisSessionService.invalidateAllUserSessions(
      userId,
      'ADMIN_REVOKE',
    );

    await this.prisma.session.updateMany({
      where: { userId, isActive: true },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: 'ADMIN_REVOKE',
      },
    });

    await this.auditService.logUserAction(adminId, AuditAction.UPDATE, {
      targetUserId: userId,
      action: 'REVOKE_ALL_SESSIONS',
    });
  }

  /**
   * Export des données d'un utilisateur (RGPD)
   */
  async exportUserData(userId: string) {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const [sessions, contacts] = await Promise.all([
      this.prisma.session.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.loginHistory.findMany({
        where: { userId },
        orderBy: { loginAt: 'desc' },
      }),
      this.prisma.contact.findMany({
        where: { email: user.email },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      profile: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      statistics: {
        loginCount: user.loginCount,
        lastLogin: user.lastLogin,
        contactCount: contacts.length,
      },
      sessions: sessions.map((s) => ({
        createdAt: s.createdAt,
        lastActivity: s.lastActivity,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
      })),
      exportDate: new Date(),
    };
  }

  // ==========================================================================
  // SECTION 4: MÉTHODES D'AVATAR
  // ==========================================================================

  /**
   * Met à jour l'avatar d'un utilisateur
   */
  async updateAvatar(
    id: string,
    avatarUrl: string,
    avatarPublicId: string,
  ): Promise<UserResponseDto> {
    const existingUser = await this.usersRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    if (existingUser.avatarPublicId) {
      await this.cloudinaryService.deleteFile(existingUser.avatarPublicId);
    }

    const updatedUser = await this.usersRepository.update(id, {
      avatarUrl,
      avatarPublicId,
    });

    await this.redisSessionService.invalidateUser(id);
    await this.redisSessionService.invalidateUserByEmail(existingUser.email);

    return this.toResponseDto(updatedUser);
  }

  /**
   * Génère un slug à partir d'une chaîne de caractères
   * @example "Jean Dupont" → "jean-dupont"
   */
  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Supprime les accents
      .replace(/[^a-z0-9]+/g, '-') // Remplace les caractères non alphanumériques par -
      .replace(/^-|-$/g, ''); // Supprime les tirets au début et à la fin
  }
}
