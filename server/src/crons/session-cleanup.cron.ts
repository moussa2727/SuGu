// session-cleanup.cron.ts

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/database/prisma.service';
import { AuthConstants } from '@/common/constants/auth.constants';
import { RevocationReason } from '@prisma/client';

@Injectable()
export class SessionCleanupCron {
  private readonly logger = new Logger(SessionCleanupCron.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Nettoyage toutes les heures des sessions expirées et inactives
   */
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredSessions() {
    const startTime = Date.now();
    this.logger.log(' Nettoyage des sessions expirées et inactives...');

    try {
      // Vérifier la connexion à la base de données
      await this.prisma.$queryRaw`SELECT 1`;

      let totalCleaned = 0;

      // 1. Nettoyer les refresh tokens expirés
      const expiredTokens = await this.prisma.refreshToken.updateMany({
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
      totalCleaned += expiredTokens.count;

      // 2. Nettoyer les sessions inactives (utiliser la constante corrigée)
      const inactivityLimit = new Date(
        Date.now() - AuthConstants.SESSION_INACTIVITY_LIMIT_MS,
      );
      const inactiveSessions = await this.prisma.session.updateMany({
        where: {
          lastActivity: { lt: inactivityLimit },
          isActive: true,
        },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: RevocationReason.INACTIVITY,
        },
      });
      totalCleaned += inactiveSessions.count;

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      this.logger.log(
        ` Nettoyage terminé: ${expiredTokens.count} tokens expirés, ` +
          `${inactiveSessions.count} sessions inactives (total: ${totalCleaned}) en ${duration}s`,
      );
    } catch (error) {
      this.logger.error(
        ` Erreur nettoyage sessions: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Nettoyage quotidien des sessions très anciennes (plus de 30 jours)
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupOldSessions() {
    const startTime = Date.now();
    this.logger.log(' Nettoyage des sessions anciennes (> 30 jours)...');

    try {
      const maxAgeDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      // Désactiver les sessions anciennes
      const result = await this.prisma.session.updateMany({
        where: {
          createdAt: { lt: maxAgeDate },
          isActive: true,
        },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: RevocationReason.SESSION_EXPIRED,
        },
      });

      //  Aussi nettoyer les refresh tokens orphelins (sans session associée)
      const orphanTokens = await this.prisma.refreshToken.updateMany({
        where: {
          isActive: true,
          sessionId: {
            notIn: (
              await this.prisma.session.findMany({
                where: { isActive: true },
                select: { sessionId: true },
              })
            ).map((s) => s.sessionId),
          },
        },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: RevocationReason.SESSION_EXPIRED,
        },
      });

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      this.logger.log(
        ` Nettoyage anciennes sessions: ${result.count} sessions, ` +
          `${orphanTokens.count} tokens orphelins désactivés en ${duration}s`,
      );
    } catch (error) {
      this.logger.error(
        ` Erreur nettoyage anciennes sessions: ${(error as Error).message}`,
      );
    }
  }
}
