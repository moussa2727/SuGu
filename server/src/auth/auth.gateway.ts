// auth.gateway.ts
// ============================================================================
// AUTH GATEWAY — étend BaseGateway
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { AuthService } from './auth.service';
import { AppEventsService } from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';

@WebSocketGateway({
  namespace: '/auth',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class AuthGateway extends baseGateway.BaseGateway {
  constructor(
    private readonly authService: AuthService,
    appEvents: AppEventsService,
  ) {
    super({ namespace: '/auth', verboseLogging: false }, appEvents);
  }

  // ── Message handlers ───────────────────────────────────────────────────────

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', {
      timestamp: new Date().toISOString(),
      namespace: this.config.namespace,
    });
  }

  @SubscribeMessage('auth:check-token')
  checkToken(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): {
    valid: boolean;
    userId?: string;
  } {
    const user = this.getUserFromSocket(client);
    return user ? { valid: true, userId: user.id } : { valid: false };
  }

  @SubscribeMessage('auth:logout')
  async handleLogout(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean }> {
    const user = this.getUserFromSocket(client);
    if (user) {
      await this.authService.logout(user.id);
      this.disconnectUserSockets(user.id, 'Déconnexion demandée');
    }
    return { success: true };
  }
}
