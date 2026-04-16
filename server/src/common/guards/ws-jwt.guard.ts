import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Observable } from 'rxjs';
import type { Socket } from 'socket.io';

interface JwtPayload {
  id: string;
  email: string;
  role: string;
}

@Injectable()
export class WsJwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const client = context.switchToWs().getClient<Socket>();
    const token = this.extractToken(client);

    if (!token) {
      throw new UnauthorizedException('Token manquant');
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      (client.data as { user: JwtPayload }).user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Token invalide');
    }
  }

  private extractToken(client: Socket): string | null {
    // Try to get token from auth header in handshake
    const authHeader = client.handshake.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // Try to get token from query params
    const tokenQuery = client.handshake.query.token;
    if (typeof tokenQuery === 'string') {
      return tokenQuery;
    }

    // Try to get token from auth object
    const authToken = (client.handshake.auth as { token?: string })?.token;
    if (typeof authToken === 'string') {
      return authToken.startsWith('Bearer ')
        ? authToken.substring(7)
        : authToken;
    }

    return null;
  }
}
