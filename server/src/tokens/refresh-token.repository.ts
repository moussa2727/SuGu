import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RefreshToken, RevocationReason } from '@prisma/client';
import { AuthConstants } from '@/common/constants/auth.constants';

interface CreateRefreshTokenData {
  userId: string;
  token: string;
  expiresAt: Date;
  sessionId: string;
  rememberMe?: boolean;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class RefreshTokenRepository {
  private readonly logger = new Logger(RefreshTokenRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateRefreshTokenData): Promise<RefreshToken> {
    // Supprimer un éventuel token dupliqué (contrainte unique sur token)
    const existingToken = await this.prisma.refreshToken.findUnique({
      where: { token: data.token },
    });

    if (existingToken) {
      await this.prisma.refreshToken.delete({
        where: { id: existingToken.id },
      });
      this.logger.warn('Token dupliqué supprimé');
    }

    // Vérifier la limite de sessions actives et supprimer la plus ancienne si nécessaire
    const activeSessions = await this.countActiveForUser(data.userId);
    if (activeSessions >= AuthConstants.MAX_ACTIVE_SESSIONS_PER_USER) {
      await this.removeOldestSession(data.userId);
    }

    return this.prisma.refreshToken.create({
      data: {
        userId: data.userId,
        token: data.token,
        expiresAt: data.expiresAt,
        sessionId: data.sessionId,
        isActive: true,
        rememberMe: data.rememberMe ?? false,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        rotationCount: 0,
      },
    });
  }

  async findByToken(token: string): Promise<RefreshToken | null> {
    return this.prisma.refreshToken.findUnique({
      where: { token },
    });
  }

  async findValidToken(token: string): Promise<RefreshToken | null> {
    return this.prisma.refreshToken.findFirst({
      where: {
        token,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async deactivate(id: string, reason?: RevocationReason): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: reason,
      },
    });
  }

  async deactivateAllForUser(
    userId: string,
    reason?: RevocationReason,
  ): Promise<number> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { userId, isActive: true },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: reason,
      },
    });
    return result.count;
  }

  async deactivateAllExceptUser(
    excludeUserId: string,
    reason?: RevocationReason,
  ): Promise<number> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { userId: { not: excludeUserId }, isActive: true },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: reason,
      },
    });
    return result.count;
  }

  /**
   * Rotation sécurisée dans une transaction atomique AVEC IDEMPOTENCE.
   *
   * Si deux requêtes parallèles tentent de roter le même token :
   * - La première rotation réussit et crée un nouveau token
   * - La seconde rotation détecte que l'ancien token est déjà inactif
   *   et retourne le token déjà créé (au lieu d'échouer avec 401)
   */
  async rotateToken(
    oldTokenId: string,
    newToken: string,
    newExpiresAt: Date,
  ): Promise<RefreshToken> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Récupérer l'ancien token
      const oldToken = await tx.refreshToken.findUnique({
        where: { id: oldTokenId },
      });

      if (!oldToken) {
        this.logger.warn(`rotateToken: Token ${oldTokenId} non trouvé`);
        throw new UnauthorizedException('Token introuvable');
      }

      // 2.  IDEMPOTENCE : Vérifier si ce token a déjà été roté
      if (!oldToken.isActive) {
        // L'ancien token est déjà inactif → chercher le token de remplacement
        const replacementToken = await tx.refreshToken.findFirst({
          where: {
            userId: oldToken.userId,
            previousTokenId: oldTokenId,
            isActive: true,
          },
        });

        if (replacementToken) {
          this.logger.log(
            `rotateToken: Token déjà roté, retour du token existant ${replacementToken.id}`,
          );
          return replacementToken;
        }

        // Token inactif mais pas de remplacement trouvé → probablement expiré
        this.logger.warn(
          `rotateToken: Token ${oldTokenId} inactif sans remplacement`,
        );
        throw new UnauthorizedException('Token invalide ou expiré');
      }

      // 3. GARDE-FOU 1 : Vérifier la limite de rotation
      if (oldToken.rotationCount >= AuthConstants.MAX_REFRESH_TOKEN_ROTATION) {
        await tx.refreshToken.update({
          where: { id: oldTokenId },
          data: {
            isActive: false,
            deactivatedAt: new Date(),
            revocationReason: RevocationReason.SESSION_EXPIRED,
          },
        });
        throw new UnauthorizedException(
          'Nombre maximum de rotations atteint, veuillez vous reconnecter',
        );
      }

      // 4. GARDE-FOU 2 : Vérifier la durée de vie absolue
      const sessionAgeMs = Date.now() - oldToken.createdAt.getTime();
      if (sessionAgeMs >= AuthConstants.SESSION_MAX_DURATION_MS) {
        await tx.refreshToken.update({
          where: { id: oldTokenId },
          data: {
            isActive: false,
            deactivatedAt: new Date(),
            revocationReason: RevocationReason.SESSION_EXPIRED,
          },
        });
        throw new UnauthorizedException(
          'Durée maximale de session atteinte, veuillez vous reconnecter',
        );
      }

      // 5. Vérifier si un token avec la même valeur existe déjà (contrainte unique)
      const existingToken = await tx.refreshToken.findUnique({
        where: { token: newToken },
      });

      if (existingToken) {
        if (
          existingToken.isActive &&
          existingToken.userId === oldToken.userId
        ) {
          this.logger.log(
            `rotateToken: Token duplicate trouvé mais actif, retour existant`,
          );
          return existingToken;
        }

        // Supprimer le token dupliqué inactif
        await tx.refreshToken.delete({
          where: { id: existingToken.id },
        });
        this.logger.log(`rotateToken: Token dupliqué inactif supprimé`);
      }

      // 6. Limite de sessions actives
      const activeSessions = await tx.refreshToken.count({
        where: {
          userId: oldToken.userId,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
      });

      if (activeSessions >= AuthConstants.MAX_ACTIVE_SESSIONS_PER_USER) {
        const oldestSession = await tx.refreshToken.findFirst({
          where: {
            userId: oldToken.userId,
            isActive: true,
            expiresAt: { gt: new Date() },
          },
          orderBy: { createdAt: 'asc' },
        });

        if (oldestSession) {
          await tx.refreshToken.update({
            where: { id: oldestSession.id },
            data: {
              isActive: false,
              deactivatedAt: new Date(),
              revocationReason: RevocationReason.ADMIN_REVOKE,
            },
          });
        }
      }

      // 7. Désactiver l'ancien token (rotation normale)
      await tx.refreshToken.update({
        where: { id: oldTokenId },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
        },
      });

      // 8. Mettre à jour la session associée
      await tx.session.updateMany({
        where: { sessionId: oldToken.sessionId, isActive: true },
        data: {
          expiresAt: newExpiresAt,
          lastActivity: new Date(),
        },
      });

      // 9. Créer le nouveau token
      const newRefreshToken = await tx.refreshToken.create({
        data: {
          userId: oldToken.userId,
          token: newToken,
          expiresAt: newExpiresAt,
          isActive: true,
          rememberMe: oldToken.rememberMe,
          sessionId: oldToken.sessionId,
          ipAddress: oldToken.ipAddress,
          userAgent: oldToken.userAgent,
          rotationCount: oldToken.rotationCount + 1,
          previousTokenId: oldTokenId,
        },
      });

      this.logger.log(
        `rotateToken: Rotation réussie ${oldTokenId} → ${newRefreshToken.id} ` +
          `(rotation ${oldToken.rotationCount + 1}/${AuthConstants.MAX_REFRESH_TOKEN_ROTATION})`,
      );

      return newRefreshToken;
    });
  }

  async countActiveForUser(userId: string): Promise<number> {
    return this.prisma.refreshToken.count({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async removeOldestSession(userId: string): Promise<void> {
    const oldestSession = await this.prisma.refreshToken.findFirst({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (oldestSession) {
      await this.deactivate(oldestSession.id, RevocationReason.ADMIN_REVOKE);
    }
  }

  async cleanupExpiredTokens(): Promise<number> {
    const result = await this.prisma.refreshToken.updateMany({
      where: {
        expiresAt: { lt: new Date() },
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: RevocationReason.SESSION_EXPIRED,
      },
    });
    return result.count;
  }

  /**
   * Deux cas traités :
   *   1. Sessions inactives (rememberMe=false uniquement) dépassant inactivityLimit
   *   2. Sessions ayant dépassé SESSION_MAX_DURATION_MS quelle que soit leur nature
   *      (y compris remember_me) — plafond absolu de 30 jours
   */
  async cleanupInactiveSessions(inactivityLimit: Date): Promise<number> {
    // Cas 1 : inactivité sur sessions normales uniquement
    // Note: lastActivity n'existe pas dans le schéma Prisma actuel
    // Utiliser createdAt comme approximation
    const inactiveResult = await this.prisma.refreshToken.updateMany({
      where: {
        createdAt: { lt: inactivityLimit },
        isActive: true,
        rememberMe: false, // ne touche PAS aux remember_me
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: RevocationReason.INACTIVITY,
      },
    });

    // Cas 2 : sessions ayant dépassé la durée de vie absolue (remember_me inclus)
    const sessionMaxAgeLimit = new Date(
      Date.now() - AuthConstants.SESSION_MAX_DURATION_MS,
    );
    const maxAgeResult = await this.prisma.refreshToken.updateMany({
      where: {
        createdAt: { lt: sessionMaxAgeLimit },
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: RevocationReason.SESSION_EXPIRED,
      },
    });

    const total = inactiveResult.count + maxAgeResult.count;
    if (maxAgeResult.count > 0) {
      this.logger.log('Nettoyage des sessions inactives');
    }
    return total;
  }
}
