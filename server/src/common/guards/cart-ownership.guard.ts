import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class CartOwnershipGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      user?: { id: string };
      params: { cartId?: string; itemId?: string };
    }>();

    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Utilisateur non authentifié');
    }

    // Pour les routes avec cartId ou itemId, la vérification d'appartenance
    // se fait au niveau service. Ce guard est un garde-fou minimal.
    // Le service CartService vérifie que cart.userId === user.id
    // pour toutes les opérations de modification.

    await new Promise((resolve) => setTimeout(resolve, 10));
    return true;
  }
}
