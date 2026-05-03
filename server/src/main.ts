import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { Request, Response, NextFunction } from 'express';
import { PrismaService } from './database/prisma.service';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { JsonExceptionFilter } from './common/filters/json-exception.filter';
import { RedisSocketAdapter } from './cache/redis-socket.adapter';

const allowedOrigins =
  process.env.NODE_ENV === 'production'
    ? ['https://sugu.com', 'https://www.sugu.com', 'https://sugu.vercel.app']
    : [
        'http://localhost:3000',
        'http://localhost:10000',
        'http://127.0.0.1:3000',
      ];

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    abortOnError: false,
  });

  const configService = app.get(ConfigService);
  const prismaService = app.get(PrismaService);
  const redisSocketAdapter = new RedisSocketAdapter(app);
  const logger = new Logger('Bootstrap');

  app.flushLogs();

  // ==================== SOCKET.IO AVEC REDIS ====================
  try {
    await redisSocketAdapter.connectToRedis();
    if (redisSocketAdapter.isActive()) {
      app.useWebSocketAdapter(redisSocketAdapter);
      logger.log('Adaptateur Redis Socket.io configuré');
    } else {
      logger.warn(
        'WebSocket fonctionnera sans adaptateur Redis (mode single-server)',
      );
    }
  } catch (error) {
    logger.warn(`Redis Socket.io non disponible: ${(error as Error).message}`);
  }

  // ==================== TRUST PROXY ====================
  try {
    const httpAdapter = app.getHttpAdapter().getInstance();
    if (
      httpAdapter &&
      'set' in httpAdapter &&
      typeof httpAdapter.set === 'function'
    ) {
      (httpAdapter as { set: (key: string, value: number) => void }).set(
        'trust proxy',
        1,
      );
    }
  } catch {
    // Ignorer les erreurs de configuration du trust proxy
  }

  // ==================== CORS NATIF NESTJS ====================
  // Pas de middleware manuel - uniquement la configuration native
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allowed: boolean) => void,
    ) => {
      // Permettre les requêtes sans origin (apps mobiles, Postman, etc.)
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        logger.warn(`CORS: Origin refusée - ${origin}`);
        callback(new Error(`Origin ${origin} non autorisée par CORS`), false);
      }
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Cookie',
      'X-CSRF-Token',
    ],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
    maxAge: 86400,
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // ==================== SÉCURITÉ ====================
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: [`'self'`],
          scriptSrc: [`'self'`, `'unsafe-inline'`, `'unsafe-eval'`],
          styleSrc: [
            `'self'`,
            `'unsafe-inline'`,
            `https://fonts.googleapis.com`,
          ],
          fontSrc: [`'self'`, `https://fonts.gstatic.com`],
          imgSrc: [
            `'self'`,
            'data:',
            'validator.swagger.io',
            'res.cloudinary.com',
          ],
          connectSrc: [`'self'`],
        },
      },
      hsts:
        process.env.NODE_ENV === 'production'
          ? { maxAge: 31536000, includeSubDomains: true }
          : false,
    }),
  );

  // ==================== COMPRESSION & COOKIES ====================
  app.use(compression({ level: 6, threshold: 1024 }));
  app.use(cookieParser(configService.get('COOKIE_SECRET')));

  // ==================== GESTION DES ERREURS DE CONNEXION ====================
  app.use(
    (
      error: { code?: string },
      req: Request,
      res: Response,
      next: NextFunction,
    ) => {
      if (error.code === 'ECONNRESET' || error.code === 'EPIPE') {
        logger.warn(`Connexion réinitialisée: ${req.method} ${req.url}`);
        return;
      }
      next(error);
    },
  );

  // ==================== PRÉFIXE GLOBAL ====================
  app.setGlobalPrefix('api/v2');

  // ==================== VALIDATION ====================
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      disableErrorMessages: process.env.NODE_ENV === 'production',
      exceptionFactory: (errors) => ({
        statusCode: 400,
        message: 'Validation échouée',
        errors: errors.map((err) => ({
          field: err.property,
          constraints: err.constraints,
        })),
      }),
    }),
  );

  // ==================== FILTRES ====================
  app.useGlobalFilters(new JsonExceptionFilter(), new PrismaExceptionFilter());

  // ==================== GRACEFUL SHUTDOWN ====================
  const gracefulShutdown = async () => {
    logger.log('Fermeture graceful...');
    await app.close();
    logger.log('Fermeture terminée');
  };

  process.on('SIGTERM', () => {
    void gracefulShutdown().then(() => process.exit(0));
  });
  process.on('SIGINT', () => {
    void gracefulShutdown().then(() => process.exit(0));
  });

  // ==================== DÉMARRAGE ====================
  const port = configService.get<number>('PORT', 10000);
  await app.listen(port, '0.0.0.0');

  logger.log(`Serveur démarré sur http://localhost:${port}`);
  logger.log(`Environnement: ${process.env.NODE_ENV ?? 'development'}`);
  logger.log(`CORS autorisé pour: ${allowedOrigins.join(', ')}`);
}

bootstrap().catch((error) => {
  console.error('Erreur fatale:', error);
  process.exit(1);
});
