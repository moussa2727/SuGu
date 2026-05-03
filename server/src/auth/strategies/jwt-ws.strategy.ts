// ============================================================================
// JWT WS STRATEGY - Validation des tokens pour WebSocket
// ============================================================================
// Utilisée par: WsJwtGuard
// Spécifique WebSocket: Extraction depuis handshake.auth ou handshake.headers
// ============================================================================

import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-custom';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';

// Types
import { TokenPayload } from '../dto/token-payload.dto';

// Interface pour le socket avec utilisateur attaché
interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    role: string;
    firstName: string;
    lastName: string;
  };
}

// Repository (réutilisé)
import { UsersRepository } from '@/users/users.repository';

@Injectable()
export class JwtWsStrategy extends PassportStrategy(Strategy, 'jwt-ws') {
  private readonly logger = new Logger(JwtWsStrategy.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly usersRepository: UsersRepository,
  ) {
    super();
  }

  /**
   * Valide le token JWT pour une connexion WebSocket
   * - Extraction depuis handshake.auth.token ou handshake.headers
   * - Vérification de la validité du token
   * - Vérification de l'utilisateur en base
   */
  async validate(client: Socket): Promise<any> {
    try {
      // Extraire le token
      const token = this.extractToken(client);

      if (!token) {
        this.logger.warn(
          `WebSocket auth failed: No token provided for client ${client.id}`,
        );
        throw new UnauthorizedException('Token manquant');
      }

      // Vérifier et décoder le token
      const jwtSecret =
        this.configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET;
      let payload: TokenPayload;

      try {
        payload = jwt.verify(token, jwtSecret!) as unknown as TokenPayload;
      } catch {
        this.logger.warn(
          `WebSocket auth failed: Invalid token for client ${client.id}`,
        );
        throw new UnauthorizedException('Token invalide');
      }

      // Vérifier que l'utilisateur existe
      const user = await this.usersRepository.findById(payload.sub);

      if (!user) {
        this.logger.warn(
          `WebSocket auth failed: User ${payload.sub} not found`,
        );
        throw new UnauthorizedException('Utilisateur non trouvé');
      }

      // Vérifier que l'utilisateur est actif
      if (!user.isActive) {
        this.logger.warn(
          `WebSocket auth failed: User ${payload.sub} is inactive`,
        );
        throw new UnauthorizedException('Compte utilisateur désactivé');
      }

      if (user.isDeleted) {
        this.logger.warn(
          `WebSocket auth failed: User ${payload.sub} is deleted`,
        );
        throw new UnauthorizedException('Compte utilisateur supprimé');
      }

      // Vérifier la suspension temporaire
      if (user.logoutUntil && new Date() < user.logoutUntil) {
        this.logger.warn(
          `WebSocket auth failed: User ${payload.sub} is suspended`,
        );
        throw new UnauthorizedException('Compte temporairement suspendu');
      }

      // Vérifier le statut du manager et de sa company
      if (user.role === 'MANAGER') {
        const profile = await this.usersRepository.findManagerProfile(user.id);
        if (!profile?.isActive || !profile?.companyIsActive) {
          this.logger.warn(
            `WebSocket auth failed: Manager ${payload.sub} company or profile is inactive`,
          );
          throw new UnauthorizedException('Company ou manager désactivé');
        }
      }

      // Attacher l'utilisateur au socket pour usage ultérieur
      (client as AuthenticatedSocket).user = {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
      };

      this.logger.log(`WebSocket auth success: User ${user.email} connected`);

      return (client as AuthenticatedSocket).user;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error(`WebSocket auth error: ${(error as Error).message}`);
      throw new UnauthorizedException('Authentification WebSocket échouée');
    }
  }

  /**
   * Extrait le token JWT depuis la connexion WebSocket
   * Priorité: handshake.auth.token > handshake.headers.authorization
   */
  private extractToken(client: Socket): string | null {
    // 1. Essayer depuis handshake.auth (recommandé pour WebSocket)
    const auth = client.handshake.auth as { token?: string };
    if (auth && auth.token) {
      return auth.token;
    }

    // 2. Essayer depuis handshake.headers.authorization
    const headers = client.handshake.headers;
    const authHeader = headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    return null;
  }
}
