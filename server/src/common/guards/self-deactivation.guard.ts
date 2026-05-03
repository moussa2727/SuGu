import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';

interface RequestWithUser {
  user: {
    role: UserRole;
    id: string;
  };
  params: {
    id?: string;
    userId?: string;
  };
  route?: {
    path?: string;
  };
}

@Injectable()
export class SelfDeactivationGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const currentUser = request.user;

    // Pour logoutAll, vérifier si c'est une route de déconnexion massive
    const isLogoutAll = request.route?.path?.includes('logout-all');

    // Pour les autres routes, vérifier les paramètres ID
    const targetId = request.params.id || request.params.userId;

    // Cas 1: logoutAll - uniquement pour les admins, mais l'admin reste connecté
    if (isLogoutAll) {
      // Seuls les admins peuvent utiliser logoutAll
      if (currentUser.role !== UserRole.ADMIN) {
        throw new ForbiddenException(
          'Seuls les administrateurs peuvent déconnecter toutes les sessions',
        );
      }
      // Pour logoutAll, l'admin ne doit pas se déconnecter lui-même
      // Le service se charge de garder les tokens de l'admin actifs
      return true;
    }

    // Cas 2: Personne ne peut se désactiver soi-même
    // - CLIENT ne peut pas se désactiver lui-même
    // - MANAGER ne peut pas se désactiver lui-même
    // - ADMIN ne peut pas se désactiver lui-même
    if (targetId && currentUser.id === targetId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas désactiver votre propre compte',
      );
    }

    return true;
  }
}
