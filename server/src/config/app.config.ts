// config/app.config.ts - Configuration applicative unique
import { registerAs } from '@nestjs/config';

// ==================== INTERFACES ====================

export interface RedisConfig {
  url: string;
  enabled: boolean;
  family?: 4 | 6;
  ttl: {
    session: number;
    rememberMe: number;
    blacklist: number;
    cache: number;
  };
  retry: {
    maxAttempts: number;
    delay: number;
  };
}

export interface BullConfig {
  enabled: boolean;
  prefix: string;
  defaultJobOptions: {
    attempts: number;
    backoff: {
      type: string;
      delay: number;
    };
    removeOnComplete: number;
    removeOnFail: number;
  };
  limiter: {
    max: number;
    duration: number;
  };
}

export interface EmailConfig {
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    password: string;
  };
  from: {
    email: string;
    name: string;
  };
  rateLimit: {
    maxPerHour: number;
    delayBetween: number;
  };
}

export interface JwtConfig {
  secret: string;
  refreshSecret: string;
  expiresIn: string;
  refreshExpiresIn: string;
}

export interface StorageConfig {
  uploadPath: string;

  maxFileSize: number;
  cloudinary: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
    folder: string;
  };
}

export interface AppConfig {
  app: {
    port: number;
    env: string;
    frontendUrl: string;
    companyName: string;
  };
  database: {
    url: string;
    maxConnections: number;
    idleTimeout: number;
    connectionTimeout: number;
    sslEnabled: boolean;
  };
  redis: RedisConfig;
  bull: BullConfig;
  email: EmailConfig;
  jwt: JwtConfig;
  storage: StorageConfig;
  security: {
    bcryptRounds: number;
    cookieSecret: string;
    throttleLimit: number;
    throttleTtl: number;
  };
  logs: {
    level: string;
    filePath: string;
  };
  backup: {
    enabled: boolean;
    path: string;
    retentionDays: number;
  };
  notifications: {
    batchSize: number;
    retryAttempts: number;
  };
  analytics: {
    retentionDays: number;
  };
}

// ==================== FONCTIONS UTILITAIRES ====================

/**
 * Détecte la famille IP (IPv4/IPv6) à partir de l'URL Redis
 */
export function detectIpFamily(url: string | undefined): 4 | 6 {
  if (!url) return 4;

  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname;

    // IPv6 : contient des deux-points et n'est pas entouré de crochets
    if (hostname && hostname.includes(':') && !hostname.includes(']')) {
      return 6;
    }

    // IPv4 ou hostname par défaut
    return 4;
  } catch {
    return 4; // Default à IPv4 en cas d'erreur
  }
}

/**
 * Parse un entier avec valeur par défaut
 */
function parseIntWithDefault(
  value: string | undefined,
  defaultValue: number,
): number {
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Parse un booléen depuis string
 */
function parseBoolean(
  value: string | undefined,
  defaultValue: boolean = false,
): boolean {
  if (value === undefined) return defaultValue;
  return value === 'true' || value === '1';
}

// ==================== CONFIGURATIONS INDIVIDUELLES ====================

/**
 * Configuration Redis complète
 */
export const redisConfig = registerAs(
  'redis',
  (): RedisConfig => ({
    url: process.env.REDIS_URL || 'redis://localhost:6379/0',
    enabled: process.env.REDIS_ENABLED !== 'false',
    family: detectIpFamily(process.env.REDIS_URL),
    ttl: {
      session: parseIntWithDefault(process.env.REDIS_SESSION_TTL, 900), // 15 minutes
      rememberMe: parseIntWithDefault(
        process.env.REDIS_REMEMBER_ME_TTL,
        604800,
      ), // 7 jours
      blacklist: parseIntWithDefault(process.env.REDIS_BLACKLIST_TTL, 86400), // 24 heures
      cache: parseIntWithDefault(process.env.CACHE_TTL, 1800), // 30 minutes
    },
    retry: {
      maxAttempts: parseIntWithDefault(process.env.REDIS_MAX_RETRIES, 3),
      delay: parseIntWithDefault(process.env.REDIS_RETRY_DELAY, 100),
    },
  }),
);

/**
 * Configuration Bull centralisée
 */
export const bullConfig = registerAs(
  'bull',
  (): BullConfig => ({
    enabled: process.env.BULL_ENABLED !== 'false',
    prefix: process.env.BULL_PREFIX || 'sugu',
    defaultJobOptions: {
      attempts: parseIntWithDefault(process.env.BULL_ATTEMPTS, 3),
      backoff: {
        type: process.env.BULL_BACKOFF_TYPE || 'exponential',
        delay: parseIntWithDefault(process.env.BULL_BACKOFF_DELAY, 5000),
      },
      removeOnComplete: parseIntWithDefault(
        process.env.BULL_REMOVE_ON_COMPLETE,
        100,
      ),
      removeOnFail: parseIntWithDefault(process.env.BULL_REMOVE_ON_FAIL, 500),
    },
    limiter: {
      max: parseIntWithDefault(process.env.BULL_LIMITER_MAX, 1000),
      duration: parseIntWithDefault(process.env.BULL_LIMITER_DURATION, 60000),
    },
  }),
);

/**
 * Configuration Email centralisée
 */
export const emailConfig = registerAs(
  'email',
  (): EmailConfig => ({
    smtp: {
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseIntWithDefault(process.env.EMAIL_PORT, 587),
      secure: parseBoolean(process.env.EMAIL_SECURE, false),
      user: process.env.EMAIL_USER || '',
      password: process.env.EMAIL_PASS || '',
    },
    from: {
      email: process.env.EMAIL_FROM || '',
      name: process.env.EMAIL_FROM_NAME || 'SuGu',
    },
    rateLimit: {
      maxPerHour: parseIntWithDefault(process.env.EMAIL_RATE_LIMIT, 500),
      delayBetween: parseIntWithDefault(process.env.EMAIL_DELAY_MS, 1000),
    },
  }),
);

/**
 * Configuration JWT
 */
export const jwtConfig = registerAs(
  'jwt',
  (): JwtConfig => ({
    secret: process.env.JWT_SECRET!,
    refreshSecret: process.env.JWT_REFRESH_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN!,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN!,
  }),
);

/**
 * Configuration Storage (fichiers + Cloudinary)
 */
export const storageConfig = registerAs(
  'storage',
  (): StorageConfig => ({
    uploadPath: process.env.UPLOAD_PATH!,
    maxFileSize: parseIntWithDefault(
      process.env.MAX_FILE_SIZE,
      10 * 1024 * 1024,
    ), // 10MB
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
      apiKey: process.env.CLOUDINARY_API_KEY!,
      apiSecret: process.env.CLOUDINARY_API_SECRET!,
      folder: process.env.CLOUDINARY_FOLDER!,
    },
  }),
);

// ==================== CONFIGURATION PRINCIPALE ====================

/**
 * Configuration principale de l'application
 */
export default registerAs('app', (): AppConfig['app'] => ({
  port: parseIntWithDefault(process.env.PORT, 10000),
  env: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL!,
  companyName: process.env.COMPANY_NAME!,
}));

export const databaseConfig = registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  maxConnections: parseIntWithDefault(process.env.DB_MAX_CONNECTIONS, 10),
  idleTimeout: parseIntWithDefault(process.env.DB_IDLE_TIMEOUT, 30000),
  connectionTimeout: parseIntWithDefault(
    process.env.DB_CONNECTION_TIMEOUT,
    2000,
  ),
  sslEnabled: parseBoolean(process.env.DB_SSL_ENABLED, false),
}));

export const securityConfig = registerAs('security', () => ({
  bcryptRounds: parseIntWithDefault(process.env.BCRYPT_ROUNDS, 10),
  cookieSecret: process.env.COOKIE_SECRET!,
  throttleLimit: parseIntWithDefault(process.env.THROTTLE_LIMIT, 60),
  throttleTtl: parseIntWithDefault(process.env.THROTTLE_TTL, 60),
}));

export const logsConfig = registerAs('logs', () => ({
  level: process.env.LOG_LEVEL!,
  filePath: process.env.LOG_FILE_PATH!,
}));

export const backupConfig = registerAs('backup', () => ({
  enabled: parseBoolean(process.env.BACKUP_ENABLED, false),
  path: process.env.BACKUP_PATH!,
  retentionDays: parseIntWithDefault(process.env.BACKUP_RETENTION_DAYS, 30),
}));

export const notificationsConfig = registerAs('notifications', () => ({
  batchSize: parseIntWithDefault(process.env.NOTIFICATION_BATCH_SIZE, 10),
  retryAttempts: parseIntWithDefault(
    process.env.NOTIFICATION_RETRY_ATTEMPTS,
    3,
  ),
}));

export const analyticsConfig = registerAs('analytics', () => ({
  retentionDays: parseIntWithDefault(process.env.ANALYTICS_RETENTION_DAYS, 90),
}));
