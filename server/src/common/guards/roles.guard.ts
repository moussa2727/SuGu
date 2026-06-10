// guards/roles.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Logger } from '@nestjs/common';
import type { CurrentUser } from '@/interfaces/current-user.interface';
import type { Request } from 'express';
import type { Socket } from 'socket.io';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Pas de restriction de rôle
    if (!requiredRoles || requiredRoles.length === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      return true;
    }

    const contextType = context.getType<'http' | 'ws' | 'rpc'>();

    let user: CurrentUser | undefined;

    if (contextType === 'ws') {
      const wsClient = context
        .switchToWs()
        .getClient<Socket & { user?: CurrentUser }>();
      user = wsClient?.user;
    } else {
      const request = context
        .switchToHttp()
        .getRequest<Request & { user?: CurrentUser }>();
      user = request?.user;
    }

    if (!user) {
      throw new UnauthorizedException('Utilisateur non authentifié');
    }

    //  Vérification du soft delete
    if (user.isDeleted === true) {
      throw new ForbiddenException(
        'Votre compte a été supprimé. Contactez le support.',
      );
    }

    //  Vérification que le compte est actif
    if (user.isActive === false) {
      throw new ForbiddenException(
        'Votre compte est désactivé. Contactez le support.',
      );
    }

    //  Vérification du blocage temporaire
    if (user.logoutUntil && new Date() < new Date(user.logoutUntil)) {
      throw new ForbiddenException(
        `Compte temporairement bloqué jusqu'au ${new Date(user.logoutUntil).toLocaleString()}`,
      );
    }

    //  Vérification du rôle requis
    const hasRequiredRole = requiredRoles.some((role) => user.role === role);
    if (!hasRequiredRole) {
      throw new ForbiddenException(
        `Accès refusé. Rôle(s) requis : ${requiredRoles.join(', ')}. Votre rôle : ${user.role}`,
      );
    }

    //  Log pour audit des accès sensibles
    if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
      const method = context.getHandler().name;
      const className = context.getClass().name;
      this.logger.log(`[ACCESS] ${user.role} accède à ${className}.${method}`);
    }

    return true;
  }
}
