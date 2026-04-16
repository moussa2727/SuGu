// src/config/app.config.ts
export default () => ({
  // Configuration serveur
  port: parseInt(process.env.PORT || '10000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL!,

  // Sécurité
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12'),
  jwtSecret: process.env.JWT_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  // Cookies
  cookieSecret: process.env.COOKIE_SECRET,
  cookieSecure: process.env.NODE_ENV === 'production',
  cookieSameSite: 'none' as const,

  // Rate limiting
  throttleLimit: parseInt(process.env.THROTTLE_LIMIT || '100'),
  throttleTtl: parseInt(process.env.THROTTLE_TTL || '60'),

  // Upload
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880'), // 5MB
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ],

  // Logs
  logLevel: process.env.LOG_LEVEL || 'info',
  logFilePath: process.env.LOG_FILE_PATH || './logs',

  // Backup
  backupEnabled: process.env.BACKUP_ENABLED === 'true',
  backupPath: process.env.BACKUP_PATH || '/data/backups',
  backupRetentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '7'),
});
