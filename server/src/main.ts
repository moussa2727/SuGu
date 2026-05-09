import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe, VersioningType, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Reflector } from '@nestjs/core';
import './tracing';

import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';

import { AppModule } from './app.module';
import { QueueService } from './queue/queue.service';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // ──  Create application ────────────────────────────────────────────────

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: false,
  });

  const config = app.get(ConfigService);

  // ──  Trust proxy ───────────────────────────────────────────────────────
  // Required behind reverse proxies so rate-limiting and logging use
  // the real client IP, not the proxy IP.
  app.set('trust proxy', 1);

  // ──  Body size limits ──────────────────────────────────────────────────
  // Multipart (images) is handled by multer and bypasses these limits.
  app.use(json({ limit: '2mb' }));
  app.use(urlencoded({ extended: true, limit: '5mb' }));

  // ──  Cookie-parser ─────────────────────────────────────────────────────
  // Signed cookies use COOKIE_SECRET so tampering is detectable server-side.
  const cookieSecret = config.getOrThrow<string>('COOKIE_SECRET');
  app.use(cookieParser(cookieSecret));

  // ── Compression ───────────────────────────────────────────────────────
  // Compress all text responses (JSON, HTML, Swagger). Skip already-
  // compressed binary content (images, uploads).
  app.use(
    compression({
      level: 6,
      threshold: 1024, // only compress responses > 1 KB
      filter: (req, res) => {
        // Never compress multipart / binary
        const ct = res.getHeader('Content-Type') as string | undefined;
        if (ct && (ct.startsWith('image/') || ct.startsWith('video/'))) {
          return false;
        }
        return compression.filter(req, res);
      },
    }),
  );

  // ── Helmet — security headers ─────────────────────────────────────────

  const isProd = config.get<string>('NODE_ENV') === 'production';

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          scriptSrc: isProd ? ["'self'"] : ["'self'", "'unsafe-inline'"], // Swagger UI in dev/staging
          styleSrc: ["'self'", "'unsafe-inline'"], // Swagger UI
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          upgradeInsecureRequests: isProd ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false, // Swagger assets need this relaxed
      hsts: {
        maxAge: 31_536_000, // 1 year
        includeSubDomains: true,
        preload: true,
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      xContentTypeOptions: true,
      xFrameOptions: { action: 'deny' },
      xXssProtection: false, // deprecated; CSP handles this
    }),
  );

  // ── CORS — STRICT: FRONTEND_URL only ──────────────────────────────────
  //
  // Only the front-end origin may make cross-origin requests to this API.
  // Cloudinary and Google SMTP are server→external calls and have zero
  // involvement in browser CORS.
  //
  // WebSocket origins are validated separately in WsJwtGuard.

  const frontendUrl = config.getOrThrow<string>('FRONTEND_URL');

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow requests with no origin (server-to-server, curl, mobile apps)
      if (!origin) {
        callback(null, true);
        return;
      }
      if (origin === frontendUrl) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin '${origin}' not allowed`));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-session-id',
      'x-request-id',
      'idempotency-key',
      'x-idempotency-key', 
    ],
    exposedHeaders: ['x-request-id', 'x-ratelimit-remaining'],
    credentials: true, // required for httpOnly cookie auth
    maxAge: 86_400, // preflight cache: 24 h
  });

  // serve static files from folder uploads/SuGu on cloudinary
  app.useStaticAssets('uploads/SuGu', {
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  });

  // ──  WebSocket adapter ─────────────────────────────────────────────────
  app.useWebSocketAdapter(new IoAdapter(app));

  // ──  Global validation pipe ─────────────────────────────────────────────
  // whitelist         → strips properties not declared in the DTO class
  // forbidNonWhitelisted → throws 400 instead of silently stripping
  // transform         → auto-cast query strings to correct types (@Type)
  // transformOptions  → enable implicit type conversion (numbers, booleans)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      stopAtFirstError: false, // collect all errors in one response
    }),
  );

  // ──  Global rate-limiting guard ────────────────────────────────────────
  // ThrottlerModule is configured in AppModule.
  // This wires the global guard so every route is protected by default.
  // Individual controllers can override with @Throttle() / @SkipThrottle().
  const reflector = app.get(Reflector);
  // Note: Import APP_GUARD from @nestjs/core for true global registration;
  // here we rely on AppModule's ThrottlerModule.forRoot() + controller-level
  // decorators. For a fully global guard, add to AppModule providers:
  //   { provide: APP_GUARD, useClass: ThrottlerGuard }
  void reflector; // referenced to avoid unused-var lint warning

  // ──  API versioning ───────────────────────────────────────────────────
  app.enableVersioning({ type: VersioningType.URI });

  // ──  Global prefix ────────────────────────────────────────────────────
  app.setGlobalPrefix('api/v2/', {
    exclude: ['/', '/health', '/api/docs', '/docs'],
  });

  // ──  Graceful shutdown ─────────────────────────────────────────────────
  // NestJS will call onModuleDestroy() on all providers before exiting,
  // giving Prisma, Redis and in-flight requests time to finish.
   // Attendre la fin des jobs avant shutdown
   app.enableShutdownHooks();
  
   // Pour BullMQ spécifiquement
   process.on('SIGTERM', async () => {
     const queueService = app.get(QueueService);
     await queueService.closeAllQueues(); // ← à implémenter
     await app.close();
   });
  // ──  Listen ───────────────────────────────────────────────────────────
  const rawPort = process.env['PORT'];
  if (!rawPort) throw new Error('PORT environment variable is required');

  const port = Number(rawPort);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  await app.listen(port, '0.0.0.0');

  logger.log(`Application running on port ${port}`);
  logger.log(`Environment: ${config.get<string>('NODE_ENV') ?? 'development'}`);
  logger.log(`Application running on URI: http://localhost:${port}`);
  logger.log(`CORS origin frontend uri: ${frontendUrl}`);
  if (!isProd) {
    logger.log(`Development mode enabled`);
  }
}

bootstrap().catch((err: unknown) => {
  console.error('Fatal bootstrap error:', err);
  process.exit(1);
});
