import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

// Modules
import { AuthModule } from '@/auth/auth.module';
import { UsersModule } from '@/users/users.module';
import { ContactsModule } from '@/contacts/contacts.module';
import { UploadModule } from '@/upload/upload.module';
import { PrismaModule } from '@/database/prisma.module';
import { MailModule } from '@/mail/mail.module';
import { CronModule } from '@/crons/cron.module';
import { TokensModule } from '@/tokens/tokens.module';
import { QueueModule } from '@/queue/queue.module';
import { FavoritesModule } from '@/products/favorites/favorites.module';
// Common
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';

// Interceptors & Filters
import { TransformInterceptor } from '@/common/interceptors/transform.interceptor';
import { LoggingInterceptor } from '@/common/interceptors/logging.interceptor';
import { HttpExceptionFilter } from '@/common/filters/http-exception.filter';

// Configuration
import { APP_GUARD, APP_PIPE, APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { AppController } from '@/app.controller';
import { EmailConfig } from '@/config/email.config';
import { ReviewsModule } from '@/reviews/reviews.module';
import { ProductsModule } from '@/products/products.module';
import { OrdersModule } from '@/orders/orders.module';
import { CompanyModule } from '@/company/company.module';
import { NotificationsModule } from '@/notifications/notifications.module';
import { AnalyticsModule } from '@/analytics/analytics.module';
import { CacheModule } from '@/cache/cache.module';
import { CartModule } from '@/cart/cart.module';
import { CategoriesModule } from '@/categories/categories.module';
import { StockModule } from '@/stock/stock.module';
import { CommonModule } from '@/common/common.module';
import { AppEventsModule } from './common/events/appevents.module';
import { AppConfigModule } from './config/app.config.module';

@Module({
  imports: [
    // ==================== CONFIGURATION ====================
    ConfigModule.forRoot({
      isGlobal: true, // Rendre ConfigService disponible partout
      envFilePath: ['.env', '.env.local'],
    }),
    AppConfigModule,

    // ==================== RATE LIMITING ====================
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get('THROTTLE_TTL', 60),
            limit: config.get('THROTTLE_LIMIT', 100),
          },
        ],
      }),
    }),

    // ==================== MODULES MÉTIER ====================
    PrismaModule,
    CommonModule,
    TokensModule,
    ContactsModule,
    QueueModule,
    MailModule,
    CronModule,
    CacheModule,
    AppEventsModule,

    AuthModule,
    UsersModule,
    UploadModule,
    CompanyModule,
    CategoriesModule,
    ProductsModule,
    FavoritesModule,
    StockModule,
    CartModule,
    OrdersModule,
    ReviewsModule,
    NotificationsModule,
    AnalyticsModule,
  ],

  controllers: [AppController],

  providers: [
    // ==================== GUARDS GLOBAUX (ordre important) ====================
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard, // 1. Authentification d'abord
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard, // 2. Puis autorisation basée sur les rôles (avec contexte utilisateur)
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard, // 3. Rate limiting EN DERNIER (avec contexte utilisateur)
    },

    // ==================== PIPE GLOBAL ====================
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
          disableErrorMessages: process.env.NODE_ENV === 'production',
        }),
    },

    // ==================== INTERCEPTEURS GLOBAUX ====================
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },

    // ==================== FILTRES GLOBAUX ====================
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },

    // ==================== SERVICES ====================
    EmailConfig,
  ],

  exports: [ConfigModule],
})
export class AppModule {
  // exporting appmodule
}
