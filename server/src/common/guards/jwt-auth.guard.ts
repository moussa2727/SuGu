import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator';
import { Observable } from 'rxjs';

// Interface pour l'utilisateur JWT
interface JwtUser {
  id: string | number;
  email: string;
  role: string;
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      this.logger.log('Route publique - accès autorisé');
      return true;
    }

    this.logger.log('Vérification JWT pour route protégée');
    return super.canActivate(context);
  }

  private maskId(id: string | number): string {
    const idStr = String(id);
    if (idStr.length <= 4) {
      return '***';
    }
    const start = idStr.substring(0, 2);
    const end = idStr.substring(idStr.length - 2);
    return `${start}***${end}`;
  }

  private maskEmail(email: string): string {
    if (!email) return '***';
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 2) {
      return `${localPart.charAt(0)}***@${domain}`;
    }
    return `${localPart.substring(0, 2)}***${localPart.charAt(localPart.length - 1)}@${domain}`;
  }

  handleRequest<TUser = JwtUser>(err: unknown, user: TUser): TUser {
    if (err || !user) {
      this.logger.error(
        `Erreur JWT: ${err instanceof Error ? err.message : 'User non trouvé'}`,
      );
      if (err instanceof Error) {
        throw err;
      }
      throw new UnauthorizedException('Accès non autorisé');
    }

    const jwtUser = user as unknown as JwtUser;

    // Log avec email et ID maskés, rôle visible
    this.logger.log(
      `JWT valide - ID: ${this.maskId(String(jwtUser.id))}, Email: ${this.maskEmail(String(jwtUser.email))}, Rôle: ${jwtUser.role}`,
    );

    return user;
  }
}
