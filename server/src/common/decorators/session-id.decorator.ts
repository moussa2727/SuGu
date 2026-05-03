// ============================================================================
// SESSION ID DECORATOR - Pour extraire le session ID des requêtes
// ============================================================================

import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Décorateur pour extraire le session ID de la requête
 * Utilisé principalement pour les paniers anonymes (guest carts)
 */
export const SessionId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string | null => {
    const request = ctx.switchToHttp().getRequest<{
      headers?: Record<string, string>;
      query?: Record<string, string>;
      body?: Record<string, string>;
      cookies?: Record<string, string>;
    }>();

    // Priorité: 1. Header X-Session-ID
    let sessionId: string | undefined = request.headers?.['x-session-id'];

    // Priorité: 2. Query parameter ?sessionId=
    if (!sessionId && request.query?.sessionId) {
      sessionId = request.query.sessionId;
    }

    // Priorité: 3. Body sessionId
    if (!sessionId && request.body?.sessionId) {
      sessionId = request.body.sessionId;
    }

    // Priorité: 4. Cookie session_id
    if (!sessionId && request.cookies?.session_id) {
      sessionId = request.cookies.session_id;
    }

    // Validation basique
    if (
      !sessionId ||
      typeof sessionId !== 'string' ||
      sessionId.trim().length === 0
    ) {
      return null;
    }

    return sessionId.trim();
  },
);
