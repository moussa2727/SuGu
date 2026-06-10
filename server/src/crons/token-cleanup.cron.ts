// token-cleanup.cron.ts

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/database/prisma.service';
import { AuthConstants } from '@/common/constants/auth.constants';

@Injectable()
export class TokenCleanupCron {
  private readonly logger = new Logger(TokenCleanupCron.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Nettoyage des reset tokens expirés et utilisés - toutes les 6 heures
   */
  @Cron(CronExpression.EVERY_6_HOURS)
  async cleanupResetTokens() {
    const startTime = Date.now();
    this.logger.log(' Nettoyage des reset tokens expirés...');

    try {
      const result = await this.prisma.resetToken.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: new Date() } }, // Expirés
            { used: true }, // Déjà utilisés
          ],
        },
      });

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      if (result.count > 0) {
        this.logger.log(
          ` ${result.count} reset tokens nettoyés en ${duration}s`,
        );
      } else {
        this.logger.debug(`Aucun reset token à nettoyer (${duration}s)`);
      }
    } catch (error) {
      this.logger.error(
        ` Erreur nettoyage reset tokens: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Nettoyage des tokens révoqués expirés - tous les jours à 2h du matin
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async cleanupRevokedTokens() {
    const startTime = Date.now();
    this.logger.log(' Nettoyage des tokens révoqués expirés...');

    try {
      //  Utiliser la constante pour la période de rétention
      const retentionDate = new Date(
        Date.now() - AuthConstants.REVOKED_TOKEN_MAX_AGE_MS,
      );

      const result = await this.prisma.revokedToken.deleteMany({
        where: {
          expiresAt: { lt: retentionDate }, // Tokens révoqués expirés depuis plus longtemps
        },
      });

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      if (result.count > 0) {
        this.logger.log(
          ` ${result.count} tokens révoqués nettoyés en ${duration}s`,
        );
      } else {
        this.logger.debug(`Aucun token révoqué à nettoyer (${duration}s)`);
      }
    } catch (error) {
      this.logger.error(
        ` Erreur nettoyage tokens révoqués: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Nettoyage hebdomadaire des anciens tokens révoqués (suppression physique)
   * Dimanche à 3h du matin
   */
  @Cron('0 3 * * 0') // Tous les dimanches à 3h
  async deepCleanupRevokedTokens() {
    const startTime = Date.now();
    this.logger.log(' Nettoyage profond des anciens tokens révoqués...');

    try {
      // Supprimer physiquement les tokens révoqués de plus de 90 jours
      const oldDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

      const result = await this.prisma.revokedToken.deleteMany({
        where: {
          createdAt: { lt: oldDate },
        },
      });

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      if (result.count > 0) {
        this.logger.log(
          ` Nettoyage profond: ${result.count} tokens supprimés définitivement en ${duration}s`,
        );
      }
    } catch (error) {
      this.logger.error(
        ` Erreur nettoyage profond tokens: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Nettoyage des tokens de rafraîchissement orphelins (sans utilisateur)
   * Tous les jours à 4h
   */
  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  async cleanupOrphanRefreshTokens() {
    const startTime = Date.now();
    this.logger.log(' Nettoyage des refresh tokens orphelins...');

    try {
      // Désactiver les refresh tokens dont l'utilisateur n'existe plus ou est supprimé
      const result = await this.prisma.refreshToken.updateMany({
        where: {
          isActive: true,
          OR: [
            {
              user: {
                isDeleted: true,
              },
            },
          ],
        },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: 'USER_DELETED',
        },
      });

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      if (result.count > 0) {
        this.logger.log(
          ` ${result.count} refresh tokens orphelins désactivés en ${duration}s`,
        );
      }
    } catch (error) {
      this.logger.error(
        ` Erreur nettoyage tokens orphelins: ${(error as Error).message}`,
      );
    }
  }
}
