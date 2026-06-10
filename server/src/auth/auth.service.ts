// ============================================================================
// AUTH SERVICE - Version complète avec generateTokens() et toutes les méthodes
// ============================================================================

import {
  Injectable,
  Logger,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { RevocationReason, AuditAction, UserRole } from '@prisma/client';

// Repositories (réutilisés)
import { UsersRepository } from '@/users/users.repository';
import { RefreshTokenRepository } from '@/tokens/refresh-token.repository';
import { ResetTokenRepository } from '@/tokens/reset-token.repository';

// Services
import { AuditService } from '@/common/logger/audit.service';
import { MailService } from '@/mail/mail.service';
import { RedisService } from '@/cache/redis.service';
import { RedisSessionService } from '@/cache/redis-session.service';
import { PrismaService } from '@/database/prisma.service';

// Types
import { CurrentUser } from '@/interfaces/current-user.interface';

// DTOs
import { RegisterDto } from './dto';
import { AuthConstants } from '@/common/constants/auth.constants';

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
  remember_me: boolean;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
    role: UserRole;
    isActive: boolean;
    canLogin: boolean;
    isTemporarilyLoggedOut: boolean;
    logoutUntil: Date | null;
    lastLogin: Date | null;
    loginCount: number;
    createdAt: Date;
    updatedAt: Date;
    managerProfileId?: string;
  };
}

interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
  rememberMe: boolean;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
    role: UserRole;
    isActive: boolean;
    canLogin: boolean;
    isTemporarilyLoggedOut: boolean;
    logoutUntil: Date | null;
    lastLogin: Date | null;
    loginCount: number;
    createdAt: Date;
    updatedAt: Date;
    managerProfileId?: string;
  };
}

interface TokenResult {
  access_token: string;
  refresh_token: string;
  session_id: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    // Repositories réutilisés
    private readonly usersRepository: UsersRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly resetTokenRepository: ResetTokenRepository,

    // Services
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly mailService: MailService,
    private readonly redisService: RedisService,
    private readonly redisSessionService: RedisSessionService,
    private readonly prisma: PrismaService,
  ) {}

  // ==========================================================================
  // SECTION 1: MÉTHODES PRIVÉES (HELPERS)
  // ==========================================================================

  private isAdminEmail(email: string): boolean {
    return email === this.configService.get<string>('ADMIN_EMAIL');
  }

  /**
   * Génère les tokens JWT (access + refresh) avec managerProfileId si nécessaire
   */
  private async generateTokens(
    userId: string,
    email: string,
    role: string,
    managerProfileId?: string,
  ): Promise<TokenResult> {
    const payload: any = { sub: userId, email, role };

    //  Ajouter managerProfileId au payload si c'est un manager
    if (managerProfileId) {
      payload.managerProfileId = managerProfileId;
    }

    const jwtSecret = this.configService.get<string>('JWT_SECRET');
    const jwtRefreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET');

    if (!jwtSecret || !jwtRefreshSecret) {
      this.logger.error('JWT secrets non configurés');
      throw new Error('Configuration JWT manquante');
    }

    const session_id = `sess_${crypto.randomUUID()}`;

    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: jwtSecret,
        expiresIn: AuthConstants.ACCESS_TOKEN_EXPIRATION,
      }),
      this.jwtService.signAsync(
        { ...payload, session_id },
        {
          secret: jwtRefreshSecret,
          expiresIn: AuthConstants.REFRESH_TOKEN_EXPIRATION,
        },
      ),
    ]);

    return { access_token, refresh_token, session_id };
  }

  // ==========================================================================
  // SECTION 2: VALIDATION ET LOGIN
  // ==========================================================================

  async validateUser(email: string, password: string): Promise<CurrentUser> {
    const cacheKey = `auth:attempt:${email.toLowerCase()}`;
    const attemptCount = await this.redisService.get<number>(cacheKey);

    if (attemptCount && attemptCount > 5) {
      throw new UnauthorizedException(
        'Trop de tentatives. Réessayez plus tard.',
      );
    }

    const user = await this.usersRepository.findByEmail(email.toLowerCase());

    if (!user) {
      await this.redisService.set(cacheKey, (attemptCount || 0) + 1, 300);
      throw new UnauthorizedException('Identifiants invalides');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Compte désactivé');
    }

    if (user.logoutUntil && new Date() < user.logoutUntil) {
      throw new UnauthorizedException(
        `Compte suspendu jusqu'au ${user.logoutUntil.toLocaleDateString()}`,
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      await this.redisService.set(cacheKey, (attemptCount || 0) + 1, 300);
      throw new UnauthorizedException('Mot de passe incorrect');
    }

    await this.redisService.del(cacheKey);

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      isActive: user.isActive,
      logoutUntil: user.logoutUntil,
      lastLogin: user.lastLogin,
      loginCount: user.loginCount,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async login(
    user: CurrentUser,
    rememberMe: boolean = false,
    request?: { ip?: string; userAgent?: string },
  ): Promise<LoginResponse> {
    // Récupérer managerProfileId si nécessaire
    let managerProfileId: string | undefined = undefined;
    if (user.role === UserRole.MANAGER) {
      const managerProfile = await this.prisma.managerProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      managerProfileId = managerProfile?.id;
    }

    const tokens = await this.generateTokens(
      user.id,
      user.email,
      user.role,
      managerProfileId,
    );

    const expiresAt = new Date(
      Date.now() +
        (rememberMe
          ? AuthConstants.REMEMBER_ME_EXPIRATION_MS
          : AuthConstants.REFRESH_TOKEN_EXPIRATION_MS),
    );

    //  CRITIQUE : Créer refresh token ET session dans la même transaction
    await this.prisma.$transaction(async (tx) => {
      // 1. Créer le refresh token
      await tx.refreshToken.create({
        data: {
          userId: user.id,
          token: tokens.refresh_token,
          expiresAt,
          sessionId: tokens.session_id,
          isActive: true,
          rememberMe: rememberMe,
          ipAddress: request?.ip,
          userAgent: request?.userAgent,
          rotationCount: 0,
        },
      });

      // 2. Créer la session correspondante
      await tx.session.create({
        data: {
          userId: user.id,
          sessionId: tokens.session_id,
          expiresAt,
          isActive: true,
          ipAddress: request?.ip ?? null,
          userAgent: request?.userAgent ?? null,
          lastActivity: new Date(),
        },
      });
    });

    // Redis (hors transaction - OK)
    await this.redisSessionService.storeSession(tokens.session_id, {
      userId: user.id,
      email: user.email,
      role: user.role,
      isRememberMe: rememberMe,
      ipAddress: request?.ip || '0.0.0.0',
      userAgent: request?.userAgent || 'Unknown',
      lastActivity: Date.now(),
    });

    await this.usersRepository.incrementLoginCount(user.id);
    await this.usersRepository.updateLastLogin(user.id);

    await this.prisma.loginHistory.create({
      data: {
        userId: user.id,
        ipAddress: request?.ip || '0.0.0.0',
        userAgent: request?.userAgent || 'Unknown',
        successful: true,
      },
    });

    const updatedUser = await this.usersRepository.findById(user.id);
    if (!updatedUser) throw new UnauthorizedException('Utilisateur non trouvé');

    await this.redisSessionService.cacheUser(user.id, updatedUser);
    await this.auditService.logUserAction(user.id, AuditAction.UPDATE, {
      action: 'LOGIN_SUCCESS',
    });

    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      token_type: 'Bearer',
      expires_in: 900,
      remember_me: rememberMe,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        fullName: `${updatedUser.firstName} ${updatedUser.lastName}`,
        phone: updatedUser.phone,
        role: updatedUser.role,
        isActive: updatedUser.isActive,
        canLogin:
          updatedUser.isActive &&
          (!updatedUser.logoutUntil || new Date() >= updatedUser.logoutUntil),
        isTemporarilyLoggedOut: updatedUser.logoutUntil
          ? new Date() < updatedUser.logoutUntil
          : false,
        logoutUntil: updatedUser.logoutUntil,
        lastLogin: updatedUser.lastLogin,
        loginCount: updatedUser.loginCount,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt,
        managerProfileId: managerProfileId,
      },
    };
  }

  // ==========================================================================
  // SECTION 3: INSCRIPTION
  // ==========================================================================

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersRepository.findByEmail(
      registerDto.email,
    );
    if (existingUser) {
      throw new ConflictException('Un utilisateur avec cet email existe déjà');
    }

    if (this.isAdminEmail(registerDto.email)) {
      const existingAdmin = await this.usersRepository.findByRole(
        UserRole.ADMIN,
      );
      if (existingAdmin) {
        throw new ConflictException('Un compte administrateur existe déjà');
      }
    }

    const hashedPassword = await bcrypt.hash(
      registerDto.password,
      parseInt(this.configService.get<string>('BCRYPT_ROUNDS') ?? '12', 10),
    );

    const userRole = this.isAdminEmail(registerDto.email)
      ? UserRole.ADMIN
      : UserRole.CLIENT;

    const user = await this.usersRepository.create({
      email: registerDto.email.toLowerCase(),
      password: hashedPassword,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      role: userRole,
      phone: registerDto.phone,
    });

    await this.mailService.sendWelcomeEmail(user.email, user.firstName);
    await this.auditService.logUserAction(user.id, AuditAction.CREATE, {
      action: 'REGISTER',
    });

    return {
      message: 'Inscription réussie',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
      },
    };
  }

  async refreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<RefreshTokenResponse> {
    const tokenDoc =
      await this.refreshTokenRepository.findByToken(refreshToken);

    if (
      !tokenDoc ||
      tokenDoc.userId !== userId ||
      !tokenDoc.isActive ||
      tokenDoc.expiresAt < new Date()
    ) {
      throw new UnauthorizedException('Refresh token invalide ou expiré');
    }

    const user = await this.usersRepository.findById(userId);
    if (!user) throw new UnauthorizedException('Utilisateur non trouvé');

    let managerProfileId: string | undefined = undefined;
    if (user.role === UserRole.MANAGER) {
      const managerProfile = await this.prisma.managerProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      managerProfileId = managerProfile?.id;
    }

    const tokens = await this.generateTokens(
      userId,
      user.email,
      user.role,
      managerProfileId,
    );
    const rememberMe = tokenDoc.rememberMe;

    const expiresAt = new Date(
      Date.now() +
        (rememberMe
          ? AuthConstants.REMEMBER_ME_EXPIRATION_MS
          : AuthConstants.REFRESH_TOKEN_EXPIRATION_MS),
    );

    //  CRITIQUE : Création nouveau + désactivation ancien + mise à jour session dans transaction
    await this.prisma.$transaction(async (tx) => {
      // 1. Désactiver l'ancien refresh token
      await tx.refreshToken.update({
        where: { id: tokenDoc.id },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: RevocationReason.MANUAL_LOGOUT,
        },
      });

      // 2. Mettre à jour la session associée (prolonger expiration)
      await tx.session.updateMany({
        where: { sessionId: tokenDoc.sessionId, isActive: true },
        data: {
          expiresAt,
          lastActivity: new Date(),
        },
      });

      // 3. Créer le nouveau refresh token
      await tx.refreshToken.create({
        data: {
          userId,
          token: tokens.refresh_token,
          expiresAt,
          sessionId: tokenDoc.sessionId,
          isActive: true,
          rememberMe,
          ipAddress: tokenDoc.ipAddress ?? undefined,
          userAgent: tokenDoc.userAgent ?? undefined,
          rotationCount: tokenDoc.rotationCount + 1,
          previousTokenId: tokenDoc.id,
        },
      });
    });

    // Mettre à jour Redis
    await this.redisSessionService.updateSessionActivity(tokenDoc.sessionId);

    await this.auditService.logUserAction(userId, AuditAction.UPDATE, {
      action: 'TOKEN_REFRESHED',
    });

    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      rememberMe,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: `${user.firstName} ${user.lastName}`,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        canLogin:
          user.isActive &&
          (!user.logoutUntil || new Date() >= user.logoutUntil),
        isTemporarilyLoggedOut: user.logoutUntil
          ? new Date() < user.logoutUntil
          : false,
        logoutUntil: user.logoutUntil,
        lastLogin: user.lastLogin,
        loginCount: user.loginCount,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        managerProfileId,
      },
    };
  }

  // ==========================================================================
  // SECTION 5: LOGOUT
  // ==========================================================================
  async logout(userId: string, refreshToken?: string) {
    await this.usersRepository.update(userId, { lastLogout: new Date() });
    await this.usersRepository.decrementLoginCount(userId);
    await this.usersRepository.incrementLogoutCount(userId);

    if (refreshToken) {
      const tokenDoc =
        await this.refreshTokenRepository.findByToken(refreshToken);
      if (tokenDoc && tokenDoc.userId === userId) {
        //  Désactiver refresh token ET session dans transaction
        await this.prisma.$transaction(async (tx) => {
          await tx.refreshToken.update({
            where: { id: tokenDoc.id },
            data: {
              isActive: false,
              deactivatedAt: new Date(),
              revocationReason: RevocationReason.MANUAL_LOGOUT,
            },
          });

          await tx.session.updateMany({
            where: { sessionId: tokenDoc.sessionId, isActive: true },
            data: {
              isActive: false,
              deactivatedAt: new Date(),
              revocationReason: RevocationReason.MANUAL_LOGOUT,
            },
          });
        });

        await this.redisSessionService.invalidateSession(
          tokenDoc.sessionId,
          'LOGOUT',
        );
      }
    } else {
      //  Désactiver TOUS les refresh tokens ET sessions
      await this.prisma.$transaction(async (tx) => {
        await tx.refreshToken.updateMany({
          where: { userId, isActive: true },
          data: {
            isActive: false,
            deactivatedAt: new Date(),
            revocationReason: RevocationReason.MANUAL_LOGOUT,
          },
        });

        await tx.session.updateMany({
          where: { userId, isActive: true },
          data: {
            isActive: false,
            deactivatedAt: new Date(),
            revocationReason: RevocationReason.MANUAL_LOGOUT,
          },
        });
      });

      await this.redisSessionService.invalidateAllUserSessions(
        userId,
        'LOGOUT_ALL',
      );
    }

    const user = await this.usersRepository.findById(userId);
    if (user) {
      await this.redisSessionService.invalidateUser(userId);
      await this.redisSessionService.invalidateUserByEmail(user.email);
    }

    await this.auditService.logUserAction(userId, AuditAction.UPDATE, {
      action: 'LOGOUT_SUCCESS',
    });

    return { message: 'Déconnexion réussie' };
  }

  async logoutAll(
    adminUserId: string,
  ): Promise<{ message: string; sessionsTerminated: number }> {
    const isLogoutAllEnabled =
      this.configService.get<string>('LOGOUT_ALL_ENABLED') !== 'false';

    if (!isLogoutAllEnabled) {
      throw new ForbiddenException(
        'La déconnexion massive est désactivée par configuration',
      );
    }

    const admin = await this.usersRepository.findById(adminUserId);
    if (!admin || admin.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Action réservée aux administrateurs');
    }

    const otherUsers = await this.prisma.user.findMany({
      where: {
        id: { not: adminUserId },
        role: { not: UserRole.ADMIN },
        isDeleted: false,
      },
      select: { id: true },
    });

    const userIds = otherUsers.map((u) => u.id);

    if (userIds.length === 0) {
      return {
        message: 'Aucun autre utilisateur non-admin à déconnecter',
        sessionsTerminated: 0,
      };
    }

    await this.prisma.refreshToken.updateMany({
      where: {
        userId: { in: userIds },
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: RevocationReason.ADMIN_REVOKE,
      },
    });

    const sessionsCount = await this.prisma.session.updateMany({
      where: {
        userId: { in: userIds },
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: RevocationReason.ADMIN_REVOKE,
      },
    });

    const logoutUntilDate = new Date();
    logoutUntilDate.setHours(logoutUntilDate.getHours() + 24);

    await this.prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: { logoutUntil: logoutUntilDate },
    });

    for (const userId of userIds) {
      await this.redisSessionService.invalidateAllUserSessions(
        userId,
        'ADMIN_LOGOUT_ALL',
      );
      await this.redisSessionService.invalidateUser(userId);
    }

    await this.auditService.logUserAction(adminUserId, AuditAction.UPDATE, {
      action: 'LOGOUT_ALL_USERS',
      affectedUsers: userIds.length,
      logoutUntil: logoutUntilDate,
    });

    return {
      message: `${userIds.length} utilisateur(s) déconnecté(s) pour 24 heures. Les administrateurs ne sont pas affectés.`,
      sessionsTerminated: sessionsCount.count,
    };
  }

  // ==========================================================================
  // SECTION 6: RÉINITIALISATION MOT DE PASSE
  // ==========================================================================

  async forgotPassword(email: string) {
    const user = await this.usersRepository.findByEmail(email.toLowerCase());

    if (!user) {
      return {
        message: 'Email de réinitialisation envoyé si le compte existe',
      };
    }

    await this.resetTokenRepository.invalidateAllForUser(user.id);

    const resetToken = await this.resetTokenRepository.create({
      userId: user.id,
      expiresIn: 2 * 60 * 60 * 1000, // 2 heures
    });

    await this.mailService.sendPasswordResetEmail(
      user.email,
      user.firstName,
      resetToken.token,
    );
    await this.auditService.logUserAction(user.id, AuditAction.UPDATE, {
      action: 'PASSWORD_RESET_REQUEST',
    });

    return { message: 'Email de réinitialisation envoyé' };
  }

  async resetPassword(token: string, newPassword: string) {
    const resetToken = await this.resetTokenRepository.findByToken(token);

    if (!resetToken || resetToken.expiresAt < new Date() || resetToken.used) {
      throw new BadRequestException('Token invalide ou expiré');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await this.usersRepository.updatePassword(
      resetToken.userId,
      hashedPassword,
    );
    await this.resetTokenRepository.markAsUsed(resetToken.id);

    const user = await this.usersRepository.findById(resetToken.userId);
    if (user) {
      await this.redisSessionService.invalidateAllUserSessions(
        resetToken.userId,
        'PASSWORD_RESET',
      );
      await this.redisSessionService.invalidateUser(resetToken.userId);
      await this.redisSessionService.invalidateUserByEmail(user.email);
    }

    await this.auditService.logUserAction(
      resetToken.userId,
      AuditAction.UPDATE,
      { action: 'PASSWORD_RESET' },
    );

    return { message: 'Mot de passe réinitialisé avec succès' };
  }

  // ==========================================================================
  // SECTION 7: CHANGEMENT MOT DE PASSE (AUTHENTIFIÉ)
  // ==========================================================================

  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ) {
    const user = await this.usersRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new UnauthorizedException('Utilisateur non trouvé');
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new BadRequestException('Ancien mot de passe incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await this.usersRepository.updatePassword(userId, hashedPassword);

    await this.redisSessionService.invalidateAllUserSessions(
      userId,
      'PASSWORD_CHANGED',
    );
    await this.redisSessionService.invalidateUser(userId);
    await this.redisSessionService.invalidateUserByEmail(user.email);

    await this.mailService.sendPasswordChangedEmail(user.email, user.firstName);
    await this.auditService.logUserAction(userId, AuditAction.PASSWORD_CHANGE, {
      action: 'PASSWORD_CHANGED',
    });

    return { message: 'Mot de passe changé avec succès' };
  }
}
