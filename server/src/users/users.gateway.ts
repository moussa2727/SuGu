// ============================================================================
// USERS GATEWAY
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  OnGatewayInit,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import {
  UseGuards,
  Logger,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Server, Socket } from 'socket.io';

// Guards WebSocket
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';

// Services
import { UsersService } from './users.service';

// Types
import { UserRole } from '@prisma/client';

// ============================================================================
// TYPES POUR LES PAYLOADS WEBSOCKET
// ============================================================================

interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
}

// ============================================================================
// WEBSOCKET GATEWAY
// ============================================================================

@WebSocketGateway({
  namespace: '/users',
  cors: { origin: '*', credentials: true },
})
@UseGuards(WsJwtGuard)
export class UsersGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(UsersGateway.name);
  private server!: Server;
  private connectedClients: Map<string, Socket> = new Map();

  constructor(private readonly usersService: UsersService) {}

  // ==========================================================================
  // LIFECYCLE HOOKS
  // ==========================================================================

  afterInit(server: Server) {
    this.server = server;
    this.logger.log('Users Gateway initialisé');
  }

  handleConnection(client: Socket) {
    const userId = this.getUserIdFromSocket(client);
    if (userId) {
      this.connectedClients.set(userId, client);
      this.logger.log(`Client connecté: ${client.id} (user: ${userId})`);
      this.broadcastUserStatus(userId, 'online');
    } else {
      this.logger.log(`Client connecté non authentifié: ${client.id}`);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = this.getUserIdFromSocket(client);
    if (userId) {
      this.connectedClients.delete(userId);
      this.logger.log(`Client déconnecté: ${client.id} (user: ${userId})`);
      this.broadcastUserStatus(userId, 'offline');
    }
  }

  // ==========================================================================
  // MÉTHODES PRIVÉES UTILITAIRES
  // ==========================================================================

  private getUserFromSocket(client: Socket): {
    id: string;
    email: string;
    role: UserRole;
  } {
    const user = (
      client as unknown as {
        user?: { id: string; email: string; role: UserRole };
      }
    ).user;
    if (!user) {
      throw new UnauthorizedException('Utilisateur non authentifié');
    }
    return user;
  }

  private getUserIdFromSocket(client: Socket): string | null {
    const user = (client as unknown as { user?: { id: string } }).user;
    return user?.id || null;
  }

  private checkAdminAccess(userRole: UserRole): void {
    if (userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Accès réservé aux administrateurs');
    }
  }

  private broadcastUserStatus(
    userId: string,
    status: 'online' | 'offline',
  ): void {
    // Broadcast only to admins — individual clients don't need to know who
    // else is online/offline.
    this.server.to('admins').emit('userStatusChanged', {
      userId,
      status,
      timestamp: new Date(),
    });
  }

  // ==========================================================================
  // HANDLERS USER
  // ==========================================================================

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('pong');
  }

  @SubscribeMessage('getProfile')
  async getProfile(@ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    const userData = await this.usersService.findById(user.id);
    if (!userData) {
      throw new UnauthorizedException('Utilisateur non trouvé');
    }
    return this.usersService.toResponseDto(userData);
  }

  @SubscribeMessage('updateProfile')
  async updateProfile(
    @MessageBody() payload: UpdateProfilePayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    const result = await this.usersService.update(user.id, payload, user.role);

    // Notify only the user's own other sessions, not everyone
    this.server.to(`user:${user.id}`).emit('profileUpdated', {
      userId: user.id,
      updatedAt: new Date(),
    });

    return result;
  }

  @SubscribeMessage('changePassword')
  async changePassword(
    @MessageBody() payload: ChangePasswordPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    await this.usersService.changePassword(
      user.id,
      payload.oldPassword,
      payload.newPassword,
    );

    // Notify only this user's other sessions to force re-auth
    this.server.to(`user:${user.id}`).emit('passwordChanged', { userId: user.id });

    return { message: 'Mot de passe changé avec succès' };
  }

  @SubscribeMessage('getMySessions')
  async getMySessions(@ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    return this.usersService.getUserSessions(user.id);
  }

  @SubscribeMessage('revokeSession')
  async revokeSession(
    @MessageBody('sessionId') sessionId: string,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    await this.usersService.revokeSession(user.id, sessionId);

    // Si la session révoquée est celle-ci, déconnecter
    const clientSessionId = (client.handshake.auth as { sessionId?: string })
      ?.sessionId;
    if (sessionId === clientSessionId) {
      client.emit('sessionRevoked', {
        message: 'Cette session a été révoquée',
      });
      client.disconnect();
    }

    return { success: true };
  }

  @SubscribeMessage('getOnlineStatus')
  getOnlineStatus(@MessageBody('userId') userId: string) {
    const isOnline = this.connectedClients.has(userId);
    return { userId, isOnline, lastSeen: isOnline ? new Date() : null };
  }

  // ==========================================================================
  // HANDLERS ADMIN
  // ==========================================================================

  @SubscribeMessage('getAllUsers')
  async getAllUsers(
    @MessageBody() payload: { page: number; limit: number },
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    this.checkAdminAccess(user.role);

    return this.usersService.findAll({
      page: payload.page || 1,
      limit: payload.limit || 10,
    });
  }

  @SubscribeMessage('getUserById')
  async getUserById(
    @MessageBody('id') id: string,
    @ConnectedSocket() client: Socket,
  ) {
    const admin = this.getUserFromSocket(client);
    this.checkAdminAccess(admin.role);

    const userData = await this.usersService.findById(id);
    if (!userData) {
      throw new NotFoundException('Utilisateur non trouvé');
    }
    return this.usersService.toResponseDto(userData);
  }

  @SubscribeMessage('updateUserStatus')
  async updateUserStatus(
    @MessageBody() payload: { id: string; isActive: boolean; reason?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const admin = this.getUserFromSocket(client);
    this.checkAdminAccess(admin.role);

    if (payload.id === admin.id) {
      throw new ForbiddenException(
        'Vous ne pouvez pas modifier votre propre statut',
      );
    }

    const result = await this.usersService.updateStatus(
      payload.id,
      { isActive: payload.isActive },
      admin.id,
    );

    this.server.to(`user:${payload.id}`).to('admins').emit('userStatusChangedByAdmin', {
      userId: payload.id,
      isActive: payload.isActive,
      reason: payload.reason,
      changedBy: admin.id,
    });

    return result;
  }

  @SubscribeMessage('updateUserRole')
  async updateUserRole(
    @MessageBody() payload: { id: string; role: UserRole; reason?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const admin = this.getUserFromSocket(client);
    this.checkAdminAccess(admin.role);

    if (payload.id === admin.id) {
      throw new ForbiddenException(
        'Vous ne pouvez pas modifier votre propre rôle',
      );
    }

    const result = await this.usersService.updateRole(
      payload.id,
      { role: payload.role, reason: payload.reason },
      admin.id,
    );

    this.server.to(`user:${payload.id}`).to('admins').emit('userRoleChanged', {
      userId: payload.id,
      newRole: payload.role,
      changedBy: admin.id,
    });

    return result;
  }

  @SubscribeMessage('deleteUser')
  async deleteUser(
    @MessageBody('id') id: string,
    @ConnectedSocket() client: Socket,
  ) {
    const admin = this.getUserFromSocket(client);
    this.checkAdminAccess(admin.role);

    if (id === admin.id) {
      throw new ForbiddenException(
        'Vous ne pouvez pas supprimer votre propre compte',
      );
    }

    await this.usersService.remove(id, admin.id);

    this.server.to('admins').emit('userDeleted', { userId: id, deletedBy: admin.id });

    // Déconnecter l'utilisateur supprimé
    const userSocket = this.connectedClients.get(id);
    if (userSocket) {
      userSocket.emit('accountDeleted', {
        message: 'Votre compte a été supprimé',
      });
      userSocket.disconnect();
    }

    return { success: true, message: 'Utilisateur supprimé' };
  }

  @SubscribeMessage('getOnlineUsers')
  getOnlineUsers(@ConnectedSocket() client: Socket) {
    const admin = this.getUserFromSocket(client);
    this.checkAdminAccess(admin.role);

    const onlineUsers = Array.from(this.connectedClients.keys());
    return { onlineUsers, count: onlineUsers.length };
  }

  @SubscribeMessage('getUserStatistics')
  async getUserStatistics(@ConnectedSocket() client: Socket) {
    const admin = this.getUserFromSocket(client);
    this.checkAdminAccess(admin.role);

    return this.usersService.getStatistics();
  }

  @SubscribeMessage('suspendUser')
  async suspendUser(
    @MessageBody() payload: { id: string; until: string; reason: string },
    @ConnectedSocket() client: Socket,
  ) {
    const admin = this.getUserFromSocket(client);
    this.checkAdminAccess(admin.role);

    const result = await this.usersService.suspendUser(
      payload.id,
      new Date(payload.until),
      payload.reason,
      admin.id,
    );

    this.server.to(`user:${payload.id}`).to('admins').emit('userSuspended', {
      userId: payload.id,
      until: payload.until,
      reason: payload.reason,
    });

    return result;
  }
}