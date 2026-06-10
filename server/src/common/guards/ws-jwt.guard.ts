// common/guards/ws-jwt.guard.ts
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

// ─────────────────────────────────────────────────────────────────────────────
// Parsing natif du header Cookie — sans aucun package npm.
//
// Algorithme : split(';') + indexOf('=') — O(n) sur le header, pas de regex.
// Identique à l'implémentation de ws-namespace-client côté client pour
// faciliter les tests croisés.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Extrait la valeur d'un cookie depuis un header `Cookie:` brut.
 * @param header  Valeur brute du header (ex: "access_token=ey...; Path=/")
 * @param name    Nom du cookie à extraire
 * @returns       Valeur décodée, ou null si absent
 */
function extractCookieFromHeader(
  header: string | undefined,
  name: string,
): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx < 0) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(eqIdx + 1).trim());
      } catch {
        // decodeURIComponent peut throw si le token contient des % malformés
        return part.slice(eqIdx + 1).trim();
      }
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────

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
    if (isPublic) return true;

    const client = context.switchToWs().getClient<Socket>();
    const token = this.extractToken(client);

    if (!token) {
      this.logger.warn(
        `[${client.nsp.name}] No token — client ${this.maskId(client.id)}`,
      );
      throw new UnauthorizedException('Token manquant');
    }

    try {
      const secret = this.configService.get<string>('JWT_SECRET');
      if (!secret) throw new UnauthorizedException('Configuration error');

      const payload = this.jwtService.verify<WsJwtPayload>(token, { secret });

      if (payload.isDeleted === true)
        throw new UnauthorizedException('Compte supprimé');
      if (payload.isActive === false)
        throw new UnauthorizedException('Compte désactivé');

      (client as AuthenticatedSocket).user = payload;

      this.logger.debug(
        `[${client.nsp.name}] Authenticated: ${this.maskEmail(payload.email)} (${payload.role})`,
      );
      return true;
    } catch (error) {
      const msg = (error as Error).message;
      this.logger.error(`[${client.nsp.name}] Auth failed: ${msg}`);
      throw new UnauthorizedException('Token invalide');
    }
  }

  private extractToken(client: Socket): string | null {
    // ── 1. Cookie dans le header handshake (parsing natif) ──────────────────
    const cookieHeader = client.handshake.headers.cookie;
    const fromCookie = extractCookieFromHeader(cookieHeader, 'access_token');
    if (fromCookie) {
      this.logger.debug(`[${client.nsp.name}] Token from cookie`);
      return fromCookie;
    }

    // ── 2. handshake.auth.token (envoyé par WsNamespaceClient) ──────────────
    const auth = client.handshake.auth as { token?: string };
    if (auth?.token) {
      this.logger.debug(`[${client.nsp.name}] Token from handshake.auth`);
      return auth.token;
    }

    // ── 3. Authorization header ──────────────────────────────────────────────
    const authHeader = client.handshake.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      this.logger.debug(`[${client.nsp.name}] Token from Authorization header`);
      return authHeader.slice(7);
    }

    this.logger.warn(
      `[${client.nsp.name}] Token extraction failed. ` +
        `cookieHeader=${!!cookieHeader} auth=${!!auth?.token} authHeader=${!!authHeader}`,
    );
    return null;
  }

  // ── Helpers de masquage ────────────────────────────────────────────────────

  private maskId(id: string): string {
    if (!id || id.length <= 4) return '***';
    return `${id.slice(0, 2)}***${id.slice(-2)}`;
  }

  private maskEmail(email: string): string {
    if (!email) return '***';
    const atIdx = email.indexOf('@');
    if (atIdx < 0) return '***';
    const local = email.slice(0, atIdx);
    const domain = email.slice(atIdx);
    if (local.length <= 3) return `***${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}${domain}`;
  }

  // ── Méthodes statiques utilitaires ────────────────────────────────────────

  static getUserFromSocket(client: Socket): WsJwtPayload {
    const user = (client as AuthenticatedSocket).user;
    if (!user) throw new UnauthorizedException('Utilisateur non authentifié');
    return user;
  }

  static getUserOrNull(client: Socket): WsJwtPayload | null {
    return (client as AuthenticatedSocket).user ?? null;
  }

  static hasRole(client: Socket, role: string): boolean {
    return this.getUserOrNull(client)?.role === role;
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
        "Accès refusé — données d'un autre manager",
      );
    }
    return user;
  }

  static getManagerId(client: Socket): string {
    const user = this.assertRole(client, ['MANAGER', 'ADMIN']);
    if (user.role === 'MANAGER') {
      if (!user.managerProfileId)
        throw new UnauthorizedException('Profil manager introuvable');
      return user.managerProfileId;
    }
    return user.managerProfileId ?? '';
  }
}
