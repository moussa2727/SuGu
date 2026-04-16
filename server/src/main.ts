import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import * as helmet from 'helmet';
import type { Request, Response, NextFunction } from 'express';
import { PrismaService } from './database/prisma.service';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { JsonExceptionFilter } from './common/filters/json-exception.filter';
import { LoggerService } from './common/logger/logger.service';
import { RedisSocketAdapter } from './cache/redis-socket.adapter';

const corsOrigins =
  process.env.NODE_ENV === 'production'
    ? ['https://sugu.com', 'https://www.sugu.com', 'https://sugu.vercel.app']
    : ['http://localhost:3000', 'http://localhost:10000'];

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    cors: false,
    abortOnError: false,
  });

  const configService = app.get(ConfigService);
  const prismaService = app.get(PrismaService);
  const logger = app.get(LoggerService);
  const redisSocketAdapter = new RedisSocketAdapter(app);
  app.useLogger(logger);
  app.flushLogs();

  // ==================== CONFIGURATION SOCKET.IO AVEC REDIS ====================
  try {
    await redisSocketAdapter.connectToRedis();
    app.useWebSocketAdapter(redisSocketAdapter);
    logger.log('Adaptateur Redis Socket.io configuré');
  } catch (error) {
    logger.warn(
      ` Adaptateur Redis Socket.io non disponible - utilisation de la mémoire: ${(error as Error).message}`,
    );
  }

  // ==================== SÉCURITÉ ====================
  interface HttpAdapterWithSet {
    set?(name: string, value: any): void;
  }
  const httpAdapter = app.getHttpAdapter().getInstance() as HttpAdapterWithSet;
  if (httpAdapter?.set) {
    httpAdapter.set('trust proxy', 1);
  }

  app.use(
    helmet.default({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: [`'self'`],
          scriptSrc: [`'self'`, `'unsafe-inline'`, `'unsafe-eval'`],
          scriptSrcAttr: [`'unsafe-inline'`],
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
          connectSrc: [`'self'`, 'gmail', 'stmp.gmail.com'],
          frameSrc: [`'self'`, `https://www.google.com`],
        },
      },
      hsts:
        process.env.NODE_ENV === 'production'
          ? { maxAge: 31536000, includeSubDomains: true }
          : false,
    }),
  );

  app.use(compression({ level: 6, threshold: 1024 }));

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Cookie',
    ],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
    maxAge: 3600,
  });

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
        logger.warn(
          `Connexion réinitialisée: ${req.method} ${req.url} - ${error.code}`,
        );
        return;
      }
      next(error);
    },
  );

  // ==================== RAW BODY POUR WEBHOOKS ====================
  // Capture raw body for webhook signature verification
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.url.startsWith('/webhooks/')) {
      let rawBody = Buffer.alloc(0);
      req.on('data', (chunk: Buffer) => {
        rawBody = Buffer.concat([rawBody, chunk]);
      });
      req.on('end', () => {
        (req as Request & { rawBody?: Buffer }).rawBody = rawBody;
        next();
      });
    } else {
      next();
    }
  });

  // ==================== PRÉFIXE GLOBAL ====================
  app.setGlobalPrefix('api/v1', {
    exclude: [
      '/uploads/',
      '/uploads/profiles/',
      // Exclure les namespaces WebSocket pour accès direct
      '/webhooks',
      '/products',
      '/orders',
      '/payments',
      '/analytics',
      '/companies',
      '/reviews',
    ],
  });

  // ==================== PIPES ====================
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
  // ==================== GESTION DES ERREURS SYSTÈME ====================
  process.on('uncaughtException', (error) => {
    logger.error(`Exception non capturée: ${error.message}`, error.stack);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    logger.error(`Rejet non géré, raison: ${String(reason)}`);
    process.exit(1);
  });

  // ==================== GRACEFUL SHUTDOWN ====================
  async function gracefulShutdown() {
    try {
      logger.log('Début de la fermeture graceful...');
      await app.close();
      logger.log('Fermeture graceful terminée avec succès');
    } catch (error) {
      logger.error(
        `Erreur lors de la fermeture graceful: ${(error as Error).message}`,
      );
    }
  }

  process.on(
    'SIGTERM',
    () => void gracefulShutdown().then(() => process.exit(0)),
  );
  process.on(
    'SIGINT',
    () => void gracefulShutdown().then(() => process.exit(0)),
  );
  prismaService.enableShutdownHooks();

  // ==================== DÉMARRAGE ====================
  const port = configService.get<number>('PORT', 10000);
  await app.listen(port, '0.0.0.0');

  logger.log(`Serveur API HTTP démarré sur : http://localhost:${port}`);
  logger.log(`Serveur WebSocket démarré sur : ws://localhost:${port}`);
  logger.log(`Environnement : ${process.env.NODE_ENV ?? 'development'}`);
}

bootstrap().catch((error) => {
  console.error('Erreur fatale au démarrage:', error);
  process.exit(1);
});
