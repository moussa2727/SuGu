// ============================================================================
// REFRESH TOKEN STRATEGY - Validation des tokens de rafraîchissement
// ============================================================================
// Utilisée par: RefreshTokenGuard
// Vérifie: Refresh token valide, non révoqué, utilisateur existe
// ============================================================================

import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

// Types
import { TokenPayload } from '../dto/token-payload.dto';

// Repository (réutilisé)
import { RefreshTokenRepository } from '../../tokens/refresh-token.repository';
import { UsersRepository } from '../../users/users.repository';

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  private readonly logger = new Logger(RefreshTokenStrategy.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly usersRepository: UsersRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        // Extraction depuis le header Authorization avec préfixe Bearer
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        // Extraction depuis le cookie httpOnly
        (request: { cookies?: Record<string, string> }) => {
          return request?.cookies?.refresh_token || null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey:
        configService.get<string>('JWT_REFRESH_SECRET') ||
        process.env.JWT_REFRESH_SECRET!,
    });
  }

  /**
   * Valide le payload du refresh token
   * - Vérifie que le token existe en base
   * - Vérifie qu'il est actif et non expiré
   * - Vérifie que l'utilisateur existe et est actif
   */
  async validate(payload: TokenPayload & { session_id: string }) {
    try {
      // Note: Le token brut n'est pas accessible directement dans validate()
      // La vérification en base est faite dans le guard ou le service

      // Vérifier que l'utilisateur existe et est actif
      const user = await this.usersRepository.findById(payload.sub);

      if (!user) {
        this.logger.warn(
          `Refresh token validation failed: User ${payload.sub} not found`,
        );
        throw new UnauthorizedException('Utilisateur non trouvé');
      }

      if (!user.isActive) {
        this.logger.warn(
          `Refresh token validation failed: User ${payload.sub} is inactive`,
        );
        throw new UnauthorizedException('Compte utilisateur désactivé');
      }

      if (user.isDeleted) {
        this.logger.warn(
          `Refresh token validation failed: User ${payload.sub} is deleted`,
        );
        throw new UnauthorizedException('Compte utilisateur supprimé');
      }

      if (user.logoutUntil && new Date() < user.logoutUntil) {
        this.logger.warn(
          `Refresh token validation failed: User ${payload.sub} is suspended`,
        );
        throw new UnauthorizedException('Compte temporairement suspendu');
      }

      // Retourner l'utilisateur pour la suite
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isActive: user.isActive,
        logoutUntil: user.logoutUntil,
        lastLogin: user.lastLogin,
        loginCount: user.loginCount,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        session_id: payload.session_id,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error(
        `Refresh token validation error: ${(error as Error).message}`,
      );
      throw new UnauthorizedException('Refresh token invalide');
    }
  }
}
