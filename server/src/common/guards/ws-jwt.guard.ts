// ws-jwt.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator';
import { Observable } from 'rxjs';
import type { Socket } from 'socket.io';
import * as cookie from 'cookie';

export interface WsJwtPayload {
  id: string;
  email: string;
  role: string;
  managerProfileId?: string;
  isActive?: boolean;
  isDeleted?: boolean;
}

export interface AuthenticatedSocket extends Socket {
  user: WsJwtPayload;
}

@Injectable()
export class WsJwtGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtGuard.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const client = context.switchToWs().getClient<Socket>();

    const token = this.extractToken(client);

    if (!token) {
      this.logger.warn(
        `No token provided for WebSocket connection from ${this.maskId(client.id)}`,
      );
      this.logger.debug(
        `Headers available: ${Object.keys(client.handshake.headers).join(', ')}`,
      );
      throw new UnauthorizedException('Token manquant');
    }

    try {
      const secret = this.configService.get<string>('JWT_SECRET');
      if (!secret) {
        this.logger.error('JWT_SECRET not configured');
        throw new UnauthorizedException('Configuration error');
      }

      const payload = this.jwtService.verify<WsJwtPayload>(token, { secret });

      if (payload.isDeleted === true) {
        throw new UnauthorizedException('Compte supprimé');
      }

      if (payload.isActive === false) {
        throw new UnauthorizedException('Compte désactivé');
      }

      (client as AuthenticatedSocket).user = payload;

      this.logger.debug(
        `WebSocket authenticated: ${this.maskEmail(payload.email)} (${payload.role})`,
      );
      return true;
    } catch (error) {
      const err = error as Error;
      this.logger.error(`WebSocket authentication failed: ${err.message}`);
      throw new UnauthorizedException('Token invalide');
    }
  }

  private extractToken(client: Socket): string | null {
    const cookieHeader = client.handshake.headers.cookie;
    if (cookieHeader) {
      try {
        const cookies = cookie.parse(cookieHeader);
        if (cookies['access_token']) {
          this.logger.debug('Token extracted from cookie');
          return cookies['access_token'];
        }
      } catch (err) {
        this.logger.warn(
          `Failed to parse cookies: ${err instanceof Error ? err.message : 'Unknown error'}`,
        );
      }
    }

    const auth = client.handshake.auth as { token?: string };
    if (auth && auth.token) {
      this.logger.debug('Token extracted from handshake.auth');
      return auth.token;
    }

    const authHeader = client.handshake.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      this.logger.debug('Token extracted from Authorization header');
      return authHeader.substring(7);
    }

    const tokenQuery = client.handshake.query.token;
    if (typeof tokenQuery === 'string') {
      this.logger.debug('Token extracted from query parameter');
      return tokenQuery;
    }

    return null;
  }

  private maskId(id: string): string {
    if (!id || id.length <= 4) {
      return '***';
    }
    return `${id.substring(0, 2)}***${id.substring(id.length - 2)}`;
  }

  private maskEmail(email: string): string {
    if (!email) return '***';
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 3) {
      return `***@${domain}`;
    }
    return `${localPart.substring(0, 2)}***${localPart.substring(localPart.length - 1)}@${domain}`;
  }

  static getUserFromSocket(client: Socket): WsJwtPayload {
    const user = (client as AuthenticatedSocket).user;
    if (!user) {
      throw new UnauthorizedException('Utilisateur non authentifié');
    }
    return user;
  }

  static getUserOrNull(client: Socket): WsJwtPayload | null {
    return (client as AuthenticatedSocket).user ?? null;
  }

  static hasRole(client: Socket, role: string): boolean {
    const user = this.getUserOrNull(client);
    return user?.role === role;
  }

  static assertRole(client: Socket, requiredRoles: string[]): WsJwtPayload {
    const user = this.getUserFromSocket(client);
    if (!requiredRoles.includes(user.role)) {
      throw new UnauthorizedException(
        `Role requis: ${requiredRoles.join(', ')}`,
      );
    }
    return user;
  }

  static assertOwnManagerData(
    client: Socket,
    requestedManagerId: string,
  ): WsJwtPayload {
    const user = this.getUserFromSocket(client);
    if (
      user.role === 'MANAGER' &&
      user.managerProfileId !== requestedManagerId
    ) {
      throw new UnauthorizedException(
        'Acces refuse - vous ne pouvez acceder qu a vos propres donnees',
      );
    }
    return user;
  }

  static getManagerId(client: Socket): string {
    const user = this.assertRole(client, ['MANAGER', 'ADMIN']);
    if (user.role === 'MANAGER') {
      if (!user.managerProfileId) {
        throw new UnauthorizedException('Profil manager non trouve');
      }
      return user.managerProfileId;
    }

    return user.managerProfileId || '';
  }
}
