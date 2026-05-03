// src/crons/cache-warming.cron.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CacheWarmingService } from '@/cache/cache-warming.service';
import { CircuitBreakerService } from '@/cache/circuit-breaker.service';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class CacheWarmingCron {
  private readonly logger = new Logger(CacheWarmingCron.name);

  constructor(
    private readonly cacheWarmingService: CacheWarmingService,
    private readonly circuitBreakerService: CircuitBreakerService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Cache warming toutes les heures
   */
  @Cron(CronExpression.EVERY_HOUR)
  async performHourlyWarmup(): Promise<void> {
    this.logger.log('Démarrage du cache warming horaire');

    try {
      const startTime = Date.now();
      await this.cacheWarmingService.performWarmup();
      const duration = Date.now() - startTime;

      this.logger.log(`Cache warming horaire terminé en ${duration}ms`);
    } catch (error) {
      this.logger.error(
        `Erreur cache warming horaire: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Cache warming complet toutes les 6 heures (plus approfondi)
   */
  @Cron('0 */6 * * *') // Toutes les 6 heures à minute 0
  async performDeepWarmup(): Promise<void> {
    this.logger.log('Démarrage du cache warming profond (6h)');

    try {
      const startTime = Date.now();

      // Effectuer le warming normal
      await this.cacheWarmingService.performWarmup();

      // Ajouter des warming spécifiques plus approfondis
      await this.performDeepSpecificWarmup();

      const duration = Date.now() - startTime;
      this.logger.log(`Cache warming profond terminé en ${duration}ms`);
    } catch (error) {
      this.logger.error(
        `Erreur cache warming profond: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Nettoyage des circuits toutes les 30 minutes
   */
  @Cron(CronExpression.EVERY_30_MINUTES)
  cleanupCircuits(): void {
    this.logger.log('Nettoyage des circuits breakers');

    try {
      // Nettoyage des circuits inactifs
      this.circuitBreakerService.cleanup();

      const stats = this.circuitBreakerService.getStats();
      this.logger.log(
        `Stats circuits: ${stats.total} total, ${stats.healthy} sains, ${stats.open} ouverts`,
      );
    } catch (error) {
      this.logger.error(
        `Erreur nettoyage circuits: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Rapport d'état toutes les heures
   */
  @Cron('0 30 * * * *') // Toutes les heures à la minute 30
  reportStatus(): void {
    this.logger.log("Rapport d'état du système");

    try {
      // Stats cache warming
      const warmingStatus = this.cacheWarmingService.getWarmingStatus();

      // Stats circuit breaker
      const circuitStats = this.circuitBreakerService.getStats();

      // Circuits individuels problématiques
      const allCircuits = this.circuitBreakerService.getAllCircuits();
      const problematicCircuits = allCircuits.filter(
        (c) =>
          c.state === 'OPEN' || (c.state === 'HALF_OPEN' && c.failures > 2),
      );

      this.logger.log(
        `
  RAPPORT D'ÉTAT SYSTÈME:
├── Cache Warming: ${warmingStatus.isWarmingUp ? 'EN COURS' : 'IDLE'} (${warmingStatus.configsCount} configs)
├── Circuit Breaker: ${circuitStats.healthy}/${circuitStats.total} sains
├── Circuits ouverts: ${circuitStats.open}
└── Circuits problématiques: ${problematicCircuits.length}
${
  problematicCircuits.length > 0
    ? problematicCircuits
        .map((c) => `    ${c.key}: ${c.state} (${c.failures} échecs)`)
        .join('\n')
    : '    Tous les circuits sont sains'
}
      `.trim(),
      );

      // Alerte si trop de circuits ouverts
      if (circuitStats.open > circuitStats.total * 0.3) {
        this.logger.warn(
          ` ALERTE: ${circuitStats.open} circuits ouverts (${Math.round((circuitStats.open / circuitStats.total) * 100)}%)`,
        );
      }
    } catch (error) {
      this.logger.error(`Erreur rapport d'état: ${(error as Error).message}`);
    }
  }

  /**
   * Cache warming spécifique pour les données utilisateur (toutes les 15 minutes)
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async warmupActiveUsers(): Promise<void> {
    this.logger.log('Cache warming utilisateurs actifs');

    try {
      // Récupérer la liste des utilisateurs actifs depuis la DB
      const activeUserIds = await this.getActiveUserIds();

      let successCount = 0;
      for (const userId of activeUserIds) {
        try {
          await this.cacheWarmingService.warmupUserData(userId);
          successCount++;
        } catch (error) {
          this.logger.error(
            `Erreur warming utilisateur ${userId}: ${(error as Error).message}`,
          );
        }
      }

      this.logger.log(
        `${successCount}/${activeUserIds.length} utilisateurs réchauffés`,
      );
    } catch (error) {
      this.logger.error(
        `Erreur warming utilisateurs actifs: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Warming profond spécifique
   */
  private async performDeepSpecificWarmup(): Promise<void> {
    this.logger.log('Warming spécifique profond...');

    // Clés spécifiques qui nécessitent un warming moins fréquent
    const deepWarmupKeys = [
      'analytics:weekly',
      'reports:monthly',
      'products:seasonal',
      'companies:statistics',
      'users:demographics',
    ];

    for (const key of deepWarmupKeys) {
      try {
        const success = await this.cacheWarmingService.warmupKey(key);
        if (success) {
          this.logger.debug(`Deep warming: ${key}`);
        }
      } catch (error) {
        this.logger.error(`Deep warming ${key}: ${(error as Error).message}`);
      }
    }
  }

  /**
   * Récupérer les IDs des utilisateurs actifs (implémentation réelle)
   */
  private async getActiveUserIds(): Promise<string[]> {
    try {
      // Récupérer les utilisateurs actifs depuis les dernières 24 heures
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      const activeUsers = await this.prisma.user.findMany({
        where: {
          OR: [
            // Utilisateurs avec activité récente
            {
              lastLogin: {
                gte: twentyFourHoursAgo,
              },
            },
            // Utilisateurs avec des commandes récentes
            {
              orders: {
                some: {
                  createdAt: {
                    gte: twentyFourHoursAgo,
                  },
                },
              },
            },
            // Utilisateurs avec des sessions actives
            {
              sessions: {
                some: {
                  expiresAt: {
                    gte: new Date(),
                  },
                },
              },
            },
          ],
          isActive: true,
        },
        select: {
          id: true,
        },
        take: 1000, // Limiter à 1000 utilisateurs pour éviter la surcharge
      });

      return activeUsers.map((user) => user.id);
    } catch (error) {
      this.logger.error('Erreur récupération utilisateurs actifs:', error);
      // Fallback vers une liste vide pour éviter de casser le processus
      return [];
    }
  }

  /**
   * Réinitialisation manuelle des circuits (endpoint d'urgence)
   */
  async emergencyReset(): Promise<void> {
    this.logger.warn("RÉINITIALISATION D'URGENCE DES CIRCUITS");

    try {
      const allCircuits = this.circuitBreakerService.getAllCircuits();

      for (const circuit of allCircuits) {
        if (circuit.state === 'OPEN' || circuit.state === 'HALF_OPEN') {
          void this.circuitBreakerService.forceClose(circuit.key);
          this.logger.log(`Circuit réinitialisé: ${circuit.key}`);
        }
      }

      // Forcer un warming complet
      await this.cacheWarmingService.performWarmup();

      this.logger.log("Réinitialisation d'urgence terminée");
    } catch (error) {
      this.logger.error(
        `Erreur réinitialisation d'urgence: ${(error as Error).message}`,
      );
    }
  }
}
