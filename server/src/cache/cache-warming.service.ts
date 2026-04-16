// ==================== FILE: cache/cache-warming.service.ts ====================
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { RedisService } from './redis.service';
import { CircuitBreakerService } from './circuit-breaker.service';

interface WarmupConfig {
  key: string;
  factory: () => Promise<unknown>;
  ttl?: number;
  priority: 'high' | 'medium' | 'low';
  description: string;
}

@Injectable()
export class CacheWarmingService implements OnApplicationBootstrap {
  private readonly logger = new Logger(CacheWarmingService.name);
  private isWarmingUp = false;
  private configs: WarmupConfig[] = [];

  constructor(
    private readonly redis: RedisService,
    private readonly circuit: CircuitBreakerService,
  ) {}

  onApplicationBootstrap() {
    this.registerDefaultConfigs();
    setTimeout(() => {
      this.performWarmup().catch((e) =>
        this.logger.error(`Warming initial échoué: ${(e as Error).message}`),
      );
    }, 5000);
  }

  private registerDefaultConfigs(): void {
    this.configs = [
      {
        key: 'products:featured',
        factory: async () => Promise.resolve({}),
        ttl: 1800,
        priority: 'high',
        description: 'Produits vedettes',
      },
      {
        key: 'categories:all',
        factory: async () => Promise.resolve({}),
        ttl: 3600,
        priority: 'high',
        description: 'Toutes les catégories',
      },
      {
        key: 'stats:overview',
        factory: async () => Promise.resolve({}),
        ttl: 300,
        priority: 'high',
        description: 'Statistiques générales',
      },
      {
        key: 'products:recent',
        factory: async () => Promise.resolve({}),
        ttl: 900,
        priority: 'medium',
        description: 'Produits récents',
      },
      {
        key: 'companies:active',
        factory: async () => Promise.resolve({}),
        ttl: 1800,
        priority: 'medium',
        description: 'Entreprises actives',
      },
      {
        key: 'reviews:latest',
        factory: async () => Promise.resolve({}),
        ttl: 600,
        priority: 'medium',
        description: 'Derniers avis',
      },
      {
        key: 'analytics:daily',
        factory: async () => Promise.resolve({}),
        ttl: 1800,
        priority: 'low',
        description: 'Analytics quotidiennes',
      },
    ];
    this.logger.log(
      `${this.configs.length} configurations de warming enregistrées`,
    );
  }

  async performWarmup(): Promise<{ success: number; errors: number }> {
    if (this.isWarmingUp) {
      this.logger.warn('Cache warming déjà en cours');
      return { success: 0, errors: 0 };
    }

    this.isWarmingUp = true;
    const start = Date.now();
    let success = 0,
      errors = 0;

    for (const priority of ['high', 'medium', 'low'] as const) {
      const batch = this.configs.filter((c) => c.priority === priority);
      if (!batch.length) continue;

      this.logger.log(`Warming priorité ${priority}: ${batch.length} clés`);

      const results = await Promise.allSettled(
        batch.map(async (config) => {
          await this.circuit.execute(
            `warmup:${config.key}`,
            async () => {
              const exists = await this.redis.exists(config.key);
              if (!exists) {
                const data = await config.factory();
                await this.redis.set(config.key, data, config.ttl);
                this.logger.debug(
                  `${config.description} (${config.key}) mis en cache`,
                );
              }
            },
            async () => {
              await this.redis.set(
                config.key,
                { warmingError: true, timestamp: Date.now() },
                60,
              );
              this.logger.warn(`Fallback pour ${config.key}`);
            },
          );
        }),
      );

      success += results.filter((r) => r.status === 'fulfilled').length;
      errors += results.filter((r) => r.status === 'rejected').length;

      if (priority !== 'low') await new Promise((r) => setTimeout(r, 1000));
    }

    this.isWarmingUp = false;
    const duration = Date.now() - start;
    this.logger.log(
      `Cache warming terminé: ${success} succès, ${errors} erreurs (${duration}ms)`,
    );
    return { success, errors };
  }

  async warmupKey(key: string): Promise<boolean> {
    const config = this.configs.find((c) => c.key === key);
    if (!config) {
      this.logger.warn(`Aucune configuration trouvée pour: ${key}`);
      return false;
    }

    try {
      await this.circuit.execute(`warmup:${key}`, async () => {
        const data = await config.factory();
        await this.redis.set(key, data, config.ttl);
      });
      return true;
    } catch (error) {
      this.logger.error(
        `Erreur warming clé ${key}: ${(error as Error).message}`,
      );
      return false;
    }
  }

  async warmupUserData(userId: string): Promise<void> {
    this.logger.log(`Warming données utilisateur: ${userId}`);

    const userConfigs: WarmupConfig[] = [
      {
        key: `user:${userId}:profile`,
        factory: async () => Promise.resolve({ id: userId }),
        ttl: 1800,
        priority: 'high',
        description: `Profil ${userId}`,
      },
      {
        key: `user:${userId}:orders`,
        factory: async () => Promise.resolve([]),
        ttl: 600,
        priority: 'medium',
        description: `Commandes ${userId}`,
      },
      {
        key: `user:${userId}:stats`,
        factory: async () => Promise.resolve({}),
        ttl: 300,
        priority: 'low',
        description: `Stats ${userId}`,
      },
    ];

    for (const config of userConfigs) {
      await this.warmupKey(config.key);
    }
  }

  getWarmingStatus(): {
    isWarmingUp: boolean;
    configsCount: number;
    configs: Array<{ key: string; priority: string; description: string }>;
  } {
    return {
      isWarmingUp: this.isWarmingUp,
      configsCount: this.configs.length,
      configs: this.configs.map((c) => ({
        key: c.key,
        priority: c.priority,
        description: c.description,
      })),
    };
  }
}
