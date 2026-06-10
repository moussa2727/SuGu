// ============================================================================
// AUTH MODULE - Configuration centrale de l'authentification
// ============================================================================

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';

// Modules externes
import { PrismaModule } from '@/database/prisma.module';
import { MailModule } from '@/mail/mail.module';
import { CacheModule } from '@/cache/cache.module';
import { UsersModule } from '@/users/users.module';

// Controllers
import { AuthController } from './auth.controller';

// Gateway
import { AuthGateway } from './auth.gateway';

// Services
import { AuthService } from './auth.service';

// Services existants
import { AuditService } from '@/common/logger/audit.service';

// Stratégies
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { RefreshTokenStrategy } from './strategies/refresh-token.strategy';
import { JwtWsStrategy } from './strategies/jwt-ws.strategy';

// Guards
import { JwtAuthGuard, RolesGuard } from '@/common/guards';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    PrismaModule,
    MailModule,
    CacheModule,
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    // Services principaux
    AuthService,
    AuthGateway,

    // Services utilitaires
    AuditService,

    // Stratégies
    LocalStrategy,
    JwtStrategy,
    RefreshTokenStrategy,
    JwtWsStrategy,

    // Guards
    JwtAuthGuard,
    RolesGuard,
    IdempotencyService,
  ],
  exports: [AuthService, PassportModule, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
