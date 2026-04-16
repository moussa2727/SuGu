// src/config/env.config.ts
import { registerAs } from '@nestjs/config';

export interface EnvConfig {
  // Application
  NODE_ENV: string;
  PORT: string;
  FRONTEND_URL: string;

  // Base de données
  DATABASE_URL: string;
  DB_MAX_CONNECTIONS: string;
  DB_IDLE_TIMEOUT: string;
  DB_CONNECTION_TIMEOUT: string;
  DB_SSL_ENABLED: string;

  // JWT
  JWT_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;

  // Cookies
  COOKIE_SECRET: string;
  BCRYPT_ROUNDS: string;

  // Rate limiting
  THROTTLE_LIMIT: string;
  THROTTLE_TTL: string;

  // Redis
  REDIS_URL: string;
  REDIS_ENABLED: string;
  REDIS_HOST: string;
  REDIS_PORT: string;
  REDIS_PASSWORD: string;
  REDIS_DB: string;

  // Stripe
  STRIPE_SECRET_KEY: string;
  STRIPE_PUBLISHABLE_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  STRIPE_WEBHOOK_TOLERANCE: string;
  STRIPE_CURRENCY: string;
  STRIPE_PRICE_BASIC: string;
  STRIPE_PRICE_PRO: string;
  STRIPE_PRICE_ENTERPRISE: string;
  STRIPE_DELIVERY_BASE_FEE: string;
  STRIPE_DELIVERY_PER_KM_FEE: string;
  STRIPE_DELIVERY_MINIMUM_FEE: string;
  STRIPE_DELIVERY_MAXIMUM_FEE: string;

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
  CLOUDINARY_FOLDER: string;

  // Email
  EMAIL_HOST: string;
  EMAIL_PORT: string;
  EMAIL_SECURE: string;
  EMAIL_USER: string;
  EMAIL_PASSWORD: string;
  EMAIL_FROM: string;
  EMAIL_FROM_NAME: string;

  // Fichiers
  UPLOAD_PATH: string;
  PDF_STORAGE_PATH: string;
  PDF_STORAGE_MODE: string;
  MAX_FILE_SIZE: string;

  // Entreprise
  COMPANY_NAME: string;
  COMPANY_ADDRESS: string;
  COMPANY_PHONE: string;
  COMPANY_EMAIL: string;
  COMPANY_SIRET: string;

  // Logs
  LOG_LEVEL: string;
  LOG_FILE_PATH: string;

  // Backup
  BACKUP_ENABLED: string;
  BACKUP_PATH: string;
  BACKUP_RETENTION_DAYS: string;

  // Webhook
  WEBHOOK_SECRET: string;

  // Cache
  CACHE_TTL: string;
  CACHE_MAX_SIZE: string;

  // Tracking
  TRACKING_INTERVAL: string;
  TRACKING_BATCH_SIZE: string;

  // Notifications
  NOTIFICATION_BATCH_SIZE: string;
  NOTIFICATION_RETRY_ATTEMPTS: string;

  // Analytics
  ANALYTICS_RETENTION_DAYS: string;
}

export default registerAs(
  'env',
  (): EnvConfig => ({
    // Application
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: process.env.PORT as string,
    FRONTEND_URL: process.env.FRONTEND_URL as string,

    // Base de données
    DATABASE_URL: process.env.DATABASE_URL as string,
    DB_MAX_CONNECTIONS: process.env.DB_MAX_CONNECTIONS as string,
    DB_IDLE_TIMEOUT: process.env.DB_IDLE_TIMEOUT as string,
    DB_CONNECTION_TIMEOUT: process.env.DB_CONNECTION_TIMEOUT as string,
    DB_SSL_ENABLED: process.env.DB_SSL_ENABLED as string,

    // JWT
    JWT_SECRET: process.env.JWT_SECRET as string,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET as string,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN as string,
    JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN as string,

    // Cookies
    COOKIE_SECRET: process.env.COOKIE_SECRET as string,
    BCRYPT_ROUNDS: process.env.BCRYPT_ROUNDS as string,

    // Rate limiting
    THROTTLE_LIMIT: process.env.THROTTLE_LIMIT as string,
    THROTTLE_TTL: process.env.THROTTLE_TTL as string,

    // Redis
    REDIS_URL: process.env.REDIS_URL as string,
    REDIS_ENABLED: process.env.REDIS_ENABLED as string,
    REDIS_HOST: process.env.REDIS_HOST as string,
    REDIS_PORT: process.env.REDIS_PORT as string,
    REDIS_PASSWORD: process.env.REDIS_PASSWORD as string,
    REDIS_DB: process.env.REDIS_DB as string,

    // Stripe
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY as string,
    STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY as string,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET as string,
    STRIPE_WEBHOOK_TOLERANCE: process.env.STRIPE_WEBHOOK_TOLERANCE as string,
    STRIPE_CURRENCY: process.env.STRIPE_CURRENCY as string,
    STRIPE_PRICE_BASIC: process.env.STRIPE_PRICE_BASIC as string,
    STRIPE_PRICE_PRO: process.env.STRIPE_PRICE_PRO as string,
    STRIPE_PRICE_ENTERPRISE: process.env.STRIPE_PRICE_ENTERPRISE as string,
    STRIPE_DELIVERY_BASE_FEE: process.env.STRIPE_DELIVERY_BASE_FEE as string,
    STRIPE_DELIVERY_PER_KM_FEE: process.env
      .STRIPE_DELIVERY_PER_KM_FEE as string,
    STRIPE_DELIVERY_MINIMUM_FEE: process.env
      .STRIPE_DELIVERY_MINIMUM_FEE as string,
    STRIPE_DELIVERY_MAXIMUM_FEE: process.env
      .STRIPE_DELIVERY_MAXIMUM_FEE as string,

    // Cloudinary
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME as string,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY as string,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET as string,
    CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER as string,

    // Email
    EMAIL_HOST: process.env.EMAIL_HOST as string,
    EMAIL_PORT: process.env.EMAIL_PORT as string,
    EMAIL_SECURE: process.env.EMAIL_SECURE as string,
    EMAIL_USER: process.env.EMAIL_USER as string,
    EMAIL_PASSWORD: process.env.EMAIL_PASSWORD as string,
    EMAIL_FROM: process.env.EMAIL_FROM as string,
    EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME as string,

    // Fichiers
    UPLOAD_PATH: process.env.UPLOAD_PATH as string,
    PDF_STORAGE_PATH: process.env.PDF_STORAGE_PATH as string,
    PDF_STORAGE_MODE: process.env.PDF_STORAGE_MODE as string,
    MAX_FILE_SIZE: process.env.MAX_FILE_SIZE as string,

    // Entreprise
    COMPANY_NAME: process.env.COMPANY_NAME as string,
    COMPANY_ADDRESS: process.env.COMPANY_ADDRESS as string,
    COMPANY_PHONE: process.env.COMPANY_PHONE as string,
    COMPANY_EMAIL: process.env.COMPANY_EMAIL as string,
    COMPANY_SIRET: process.env.COMPANY_SIRET as string,

    // Logs
    LOG_LEVEL: process.env.LOG_LEVEL as string,
    LOG_FILE_PATH: process.env.LOG_FILE_PATH as string,

    // Backup
    BACKUP_ENABLED: process.env.BACKUP_ENABLED as string,
    BACKUP_PATH: process.env.BACKUP_PATH as string,
    BACKUP_RETENTION_DAYS: process.env.BACKUP_RETENTION_DAYS as string,

    // Webhook
    WEBHOOK_SECRET: process.env.WEBHOOK_SECRET as string,

    // Cache
    CACHE_TTL: process.env.CACHE_TTL as string,
    CACHE_MAX_SIZE: process.env.CACHE_MAX_SIZE as string,

    // Tracking
    TRACKING_INTERVAL: process.env.TRACKING_INTERVAL as string,
    TRACKING_BATCH_SIZE: process.env.TRACKING_BATCH_SIZE as string,

    // Notifications
    NOTIFICATION_BATCH_SIZE: process.env.NOTIFICATION_BATCH_SIZE as string,
    NOTIFICATION_RETRY_ATTEMPTS: process.env
      .NOTIFICATION_RETRY_ATTEMPTS as string,

    // Analytics
    ANALYTICS_RETENTION_DAYS: process.env.ANALYTICS_RETENTION_DAYS as string,
  }),
);
