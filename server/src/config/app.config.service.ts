// config/config.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AppConfig,
  RedisConfig,
  BullConfig,
  EmailConfig,
  JwtConfig,
  StorageConfig,
} from './app.config';

@Injectable()
export class AppConfigService {
  private readonly logger = new Logger(AppConfigService.name);

  constructor(private configService: ConfigService) {
    this.logger.log('AppConfigService initialisé');
  }

  // ==================== APPLICATION ====================

  get app() {
    return {
      port: this.configService.get<number>('app.port', 10000),
      env: this.configService.get<string>('app.env', 'development'),
      frontendUrl: this.configService.get<string>(
        'app.frontendUrl',
        'http://localhost:3000',
      ),
      companyName: this.configService.get<string>('app.companyName', 'SuGu'),
      companyEmail: this.configService.get<string>('app.companyEmail'),
      companyPhone: this.configService.get<string>('app.companyPhone'),
      companyAddress: this.configService.get<string>('app.companyAddress'),
      companySiret: this.configService.get<string>('app.companySiret'),
      isProduction: () => this.app.env === 'production',
      isDevelopment: () => this.app.env === 'development',
      isTest: () => this.app.env === 'test',
    };
  }

  // ==================== DATABASE ====================

  get database() {
    return {
      url: this.configService.get<string>('database.url'),
      maxConnections: this.configService.get<number>(
        'database.maxConnections',
        10,
      ),
      idleTimeout: this.configService.get<number>(
        'database.idleTimeout',
        30000,
      ),
      connectionTimeout: this.configService.get<number>(
        'database.connectionTimeout',
        2000,
      ),
      sslEnabled: this.configService.get<boolean>('database.sslEnabled', false),
    };
  }

  // ==================== REDIS ====================

  get redis(): RedisConfig {
    return {
      url: this.configService.get<string>(
        'redis.url',
        'redis://localhost:6379/0',
      ),
      enabled: this.configService.get<boolean>('redis.enabled', true),
      family: this.configService.get<4 | 6>('redis.family', 4),
      ttl: {
        session: this.configService.get<number>('redis.ttl.session', 900),
        rememberMe: this.configService.get<number>(
          'redis.ttl.rememberMe',
          604800,
        ),
        blacklist: this.configService.get<number>('redis.ttl.blacklist', 86400),
        cache: this.configService.get<number>('redis.ttl.cache', 1800),
      },
      retry: {
        maxAttempts: this.configService.get<number>(
          'redis.retry.maxAttempts',
          3,
        ),
        delay: this.configService.get<number>('redis.retry.delay', 100),
      },
    };
  }

  getRedisTtl(type: 'session' | 'rememberMe' | 'blacklist' | 'cache'): number {
    return this.redis.ttl[type];
  }

  isRedisEnabled(): boolean {
    return this.redis.enabled && !!this.redis.url;
  }

  // ==================== BULL ====================

  get bull(): BullConfig {
    return {
      enabled: this.configService.get<boolean>('bull.enabled', true),
      prefix: this.configService.get<string>('bull.prefix', 'sugu'),
      defaultJobOptions: {
        attempts: this.configService.get<number>(
          'bull.defaultJobOptions.attempts',
          3,
        ),
        backoff: {
          type: this.configService.get<string>(
            'bull.defaultJobOptions.backoff.type',
            'exponential',
          ),
          delay: this.configService.get<number>(
            'bull.defaultJobOptions.backoff.delay',
            5000,
          ),
        },
        removeOnComplete: this.configService.get<number>(
          'bull.defaultJobOptions.removeOnComplete',
          100,
        ),
        removeOnFail: this.configService.get<number>(
          'bull.defaultJobOptions.removeOnFail',
          500,
        ),
      },
      limiter: {
        max: this.configService.get<number>('bull.limiter.max', 1000),
        duration: this.configService.get<number>(
          'bull.limiter.duration',
          60000,
        ),
      },
    };
  }

  isBullEnabled(): boolean {
    return this.bull.enabled && this.isRedisEnabled();
  }

  // ==================== EMAIL ====================

  get email(): EmailConfig {
    return {
      smtp: {
        host: this.configService.get<string>(
          'email.smtp.host',
          'smtp.gmail.com',
        ),
        port: this.configService.get<number>('email.smtp.port', 587),
        secure: this.configService.get<boolean>('email.smtp.secure', false),
        user: this.configService.get<string>('email.smtp.user', ''),
        password: this.configService.get<string>('email.smtp.password', ''),
      },
      from: {
        email: this.configService.get<string>('email.from.email', ''),
        name: this.configService.get<string>('email.from.name', 'SuGu'),
      },
      rateLimit: {
        maxPerHour: this.configService.get<number>(
          'email.rateLimit.maxPerHour',
          500,
        ),
        delayBetween: this.configService.get<number>(
          'email.rateLimit.delayBetween',
          1000,
        ),
      },
    };
  }

  isEmailConfigured(): boolean {
    return !!(this.email.smtp.user && this.email.smtp.password);
  }

  getEmailFrom(): string {
    return this.email.from.email || this.email.smtp.user;
  }

  // ==================== JWT ====================

  get jwt(): JwtConfig {
    return {
      secret: this.configService.get<string>('jwt.secret', ''),
      refreshSecret: this.configService.get<string>('jwt.refreshSecret', ''),
      expiresIn: this.configService.get<string>('jwt.expiresIn', '24h'),
      refreshExpiresIn: this.configService.get<string>(
        'jwt.refreshExpiresIn',
        '7d',
      ),
    };
  }

  isJwtConfigured(): boolean {
    return !!(this.jwt.secret && this.jwt.refreshSecret);
  }

  // ==================== STORAGE ====================

  get storage(): StorageConfig {
    return {
      uploadPath: this.configService.get<string>(
        'storage.uploadPath',
        './uploads',
      ),
      maxFileSize: this.configService.get<number>(
        'storage.maxFileSize',
        10 * 1024 * 1024,
      ),
      cloudinary: {
        cloudName: this.configService.get<string>(
          'storage.cloudinary.cloudName',
          '',
        ),
        apiKey: this.configService.get<string>('storage.cloudinary.apiKey', ''),
        apiSecret: this.configService.get<string>(
          'storage.cloudinary.apiSecret',
          '',
        ),
        folder: this.configService.get<string>(
          'storage.cloudinary.folder',
          'sugu',
        ),
      },
    };
  }

  isCloudinaryConfigured(): boolean {
    return !!(
      this.storage.cloudinary.cloudName &&
      this.storage.cloudinary.apiKey &&
      this.storage.cloudinary.apiSecret
    );
  }

  // ==================== SECURITY ====================

  get security() {
    return {
      bcryptRounds: this.configService.get<number>('security.bcryptRounds', 10),
      cookieSecret: this.configService.get<string>('security.cookieSecret', ''),
      throttleLimit: this.configService.get<number>(
        'security.throttleLimit',
        60,
      ),
      throttleTtl: this.configService.get<number>('security.throttleTtl', 60),
    };
  }

  // ==================== LOGS ====================

  get logs() {
    return {
      level: this.configService.get<string>('logs.level', 'info'),
      filePath: this.configService.get<string>('logs.filePath', './logs'),
    };
  }

  // ==================== BACKUP ====================

  get backup() {
    return {
      enabled: this.configService.get<boolean>('backup.enabled', false),
      path: this.configService.get<string>('backup.path', './backups'),
      retentionDays: this.configService.get<number>('backup.retentionDays', 30),
    };
  }

  // ==================== NOTIFICATIONS ====================

  get notifications() {
    return {
      batchSize: this.configService.get<number>('notifications.batchSize', 10),
      retryAttempts: this.configService.get<number>(
        'notifications.retryAttempts',
        3,
      ),
    };
  }

  // ==================== ANALYTICS ====================

  get analytics() {
    return {
      retentionDays: this.configService.get<number>(
        'analytics.retentionDays',
        90,
      ),
    };
  }

  // ==================== MÉTHODES UTILITAIRES ====================

  /**
   * Masque un email pour les logs
   */
  maskEmail(email: string | undefined): string {
    if (!email) return '***';
    const [localPart, domain] = email.split('@');
    if (!domain) return '***';

    if (localPart.length <= 2) {
      return `${localPart.charAt(0)}***@${domain}`;
    }
    return `${localPart.substring(0, 2)}***${localPart.charAt(localPart.length - 1)}@${domain}`;
  }

  /**
   * Masque une chaîne pour les logs
   */
  maskString(str: string, showStart: number = 2, showEnd: number = 2): string {
    if (!str || str.length <= showStart + showEnd) {
      return '*'.repeat(Math.min(str.length, 4));
    }
    const start = str.substring(0, showStart);
    const end = str.substring(str.length - showEnd);
    const maskedLength = Math.min(str.length - showStart - showEnd, 8);
    return `${start}${'*'.repeat(maskedLength)}${end}`;
  }

  /**
   * Vérifie la santé de la configuration
   */
  healthCheck(): {
    healthy: boolean;
    warnings: string[];
    errors: string[];
  } {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Vérification Redis
    if (!this.isRedisEnabled()) {
      warnings.push(
        'Redis est désactivé - le cache et les queues seront limités',
      );
    }

    // Vérification Email
    if (!this.isEmailConfigured()) {
      warnings.push(
        'Email non configuré - les notifications par email ne fonctionneront pas',
      );
    }

    // Vérification JWT
    if (!this.isJwtConfigured()) {
      errors.push("JWT non configuré - l'authentification ne fonctionnera pas");
    }

    // Vérification Base de données
    if (!this.database.url) {
      errors.push(
        "DATABASE_URL non définie - l'application ne peut pas démarrer",
      );
    }

    // Vérification environnement production
    if (this.app.isProduction()) {
      if (this.jwt.secret === 'default-secret-change-me') {
        errors.push(
          ' CRITIQUE: JWT_SECRET utilise une valeur par défaut en production',
        );
      }
      if (this.security.cookieSecret === 'default-cookie-secret') {
        warnings.push(
          'COOKIE_SECRET utilise une valeur par défaut en production',
        );
      }
    }

    return {
      healthy: errors.length === 0,
      warnings,
      errors,
    };
  }

  /**
   * Affiche un résumé de la configuration (pour le démarrage)
   */
  logConfigSummary(): void {
    const health = this.healthCheck();

    this.logger.log(' Configuration Summary:');
    this.logger.log(`   Environment: ${this.app.env}`);
    this.logger.log(`   Port: ${this.app.port}`);
    this.logger.log(
      `   Redis: ${this.isRedisEnabled() ? ' Enabled' : ' Disabled'}`,
    );
    this.logger.log(
      `   Email: ${this.isEmailConfigured() ? ' Configured' : ' Not configured'}`,
    );
    this.logger.log(
      `   JWT: ${this.isJwtConfigured() ? ' Configured' : ' Not configured'}`,
    );
    this.logger.log(
      `   Cloudinary: ${this.isCloudinaryConfigured() ? ' Configured' : ' Not configured'}`,
    );

    if (health.warnings.length > 0) {
      this.logger.warn(' Configuration Warnings:');
      health.warnings.forEach((w) => this.logger.warn(`   - ${w}`));
    }

    if (health.errors.length > 0) {
      this.logger.error(' Configuration Errors:');
      health.errors.forEach((e) => this.logger.error(`   - ${e}`));
    }
  }
}
