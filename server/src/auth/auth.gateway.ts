// ============================================================================
// AUTH GATEWAY - WebSocket pour l'authentification temps réel
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  OnGatewayInit,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { UseGuards, Logger } from '@nestjs/common';
import { Socket } from 'socket.io';

// Guards
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';

// Service
import { AuthService } from './auth.service';

// Types
import { UserRole } from '@prisma/client';

@WebSocketGateway({
  namespace: '/auth',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
@UseGuards(WsJwtGuard) // RolesGuard ne fonctionne pas en WS
export class AuthGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(AuthGateway.name);

  constructor(private readonly authService: AuthService) {}

  afterInit() {
    this.logger.log('Auth Gateway initialisé');
  }

  handleConnection(client: Socket) {
    const user = this.getUserFromSocket(client);
    if (!user) return;

    // Chaque utilisateur a sa room personnelle
    void client.join(`user:${user.id}`);

    // Room par rôle
    void client.join(`role:${user.role}`);

    // Room admin globale
    if (user.role === UserRole.ADMIN) {
      void client.join('admins');
    }

    // Room company pour les managers (gérée dans CompanyGateway)
    this.logger.log(`Client ${user.id} connecté et assigné aux rooms`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client déconnecté: ${client.id}`);
  }

  private getUserFromSocket(
    client: Socket,
  ): { id: string; email: string; role: UserRole } | null {
    const user = (
      client as unknown as {
        user?: { id: string; email: string; role: UserRole };
      }
    ).user;
    return user || null;
  }

  @SubscribeMessage('auth:ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('auth:pong');
  }

  @SubscribeMessage('auth:check-token')
  checkToken(@ConnectedSocket() client: Socket): {
    valid: boolean;
    userId?: string;
  } {
    const user = this.getUserFromSocket(client);
    if (!user) {
      return { valid: false };
    }
    return { valid: true, userId: user.id };
  }

  @SubscribeMessage('auth:logout')
  async handleLogout(
    @ConnectedSocket() client: Socket,
  ): Promise<{ success: boolean }> {
    const user = this.getUserFromSocket(client);
    if (user) {
      await this.authService.logout(user.id);
      client.disconnect();
    }
    return { success: true };
  }
}
