// ============================================================================
// LOCAL STRATEGY - Validation des identifiants (email/password)
// ============================================================================
// Utilisée par: LocalAuthGuard
// Vérifie: Email + Password valides
// ============================================================================

import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  private readonly logger = new Logger(LocalStrategy.name);

  constructor(private readonly authService: AuthService) {
    super({
      usernameField: 'email',
      passwordField: 'password',
    });
  }

  /**
   * Valide les identifiants de connexion
   * - Appelle AuthService.validateUser()
   * - Retourne l'utilisateur si valide
   * - Lance UnauthorizedException si invalide
   */
  async validate(email: string, password: string) {
    try {
      const user = await this.authService.validateUser(email, password);

      if (!user) {
        this.logger.warn(`Local validation failed for email: ${email}`);
        throw new UnauthorizedException('Identifiants invalides');
      }

      return user;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error(`Local validation error: ${(error as Error).message}`);
      throw new UnauthorizedException(
        'Erreur lors de la validation des identifiants',
      );
    }
  }
}
