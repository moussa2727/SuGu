// ============================================================================
// AUTH MODULE - Configuration centrale de l'authentification
// ============================================================================
// Ordre: Repository (Users) -> Services -> Gateway -> Controller
// Note: Réutilise UsersRepository sans duplication
// ============================================================================

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

// Modules externes
import { PrismaModule } from '@/database/prisma.module';
import { MailModule } from '@/mail/mail.module';
import { CacheModule } from '@/cache/cache.module';

// Controllers
import { AuthController } from './auth.controller';

// Gateway
import { AuthGateway } from './auth.gateway';

// Services
import { AuthService } from './auth.service';

// Réutilisation des repositories existants (pas de duplication)
import { UsersRepository } from '@/users/users.repository';
import { RefreshTokenRepository } from '@/tokens/refresh-token.repository';
import { ResetTokenRepository } from '@/tokens/reset-token.repository';

// Services existants
import { AuditService } from '@/common/logger/audit.service';

@Module({
  imports: [
    PrismaModule,
    MailModule,
    CacheModule,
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

    // Repositories (réutilisés depuis users)
    UsersRepository,
    RefreshTokenRepository,
    ResetTokenRepository,

    // Services utilitaires
    AuditService,
  ],
  exports: [AuthService],
})
export class AuthModule {}
