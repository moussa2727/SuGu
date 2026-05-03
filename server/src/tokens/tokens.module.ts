import { Module, Global } from '@nestjs/common';
import { PrismaModule } from '@/database/prisma.module';
import { RefreshTokenRepository } from '@/tokens/refresh-token.repository';
import { SessionRepository } from '@/tokens/session.repository';
import { ResetTokenRepository } from '@/tokens/reset-token.repository';
import { RevokedTokenRepository } from '@/tokens/revoked-token.repository';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [
    RefreshTokenRepository,
    SessionRepository,
    ResetTokenRepository,
    RevokedTokenRepository,
  ],
  exports: [
    RefreshTokenRepository,
    SessionRepository,
    ResetTokenRepository,
    RevokedTokenRepository,
  ],
})
export class TokensModule {}
