// users/users.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import {
  UseGuards,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UsersService } from './users.service';
import { BaseGateway } from '@/common/events/base.gateway';
import type { AuthenticatedSocket } from '@/common/events/base.gateway';
import { AppEventsService } from '@/common/events/app-events.service';

interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
}

interface UpdateUserStatusPayload {
  id: string;
  isActive: boolean;
  reason?: string;
}

interface UpdateUserRolePayload {
  id: string;
  role: UserRole;
  reason?: string;
}

interface SuspendUserPayload {
  id: string;
  until: string;
  reason: string;
}

@WebSocketGateway({
  namespace: '/users',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class UsersGateway extends BaseGateway {
  constructor(
    private readonly usersService: UsersService,
    appEvents: AppEventsService,
  ) {
    super(
      {
        namespace: '/users',
        verboseLogging: process.env.NODE_ENV !== 'production',
        allowUnauthenticated: false,
        autoRooms: {
          [UserRole.ADMIN]: ['users:admin'],
          [UserRole.MANAGER]: ['users:manager'],
          [UserRole.CLIENT]: ['users:client'],
        },
      },
      appEvents,
    );
  }

  protected override async sendInitialData(
    socket: AuthenticatedSocket,
    user: AuthenticatedSocket['user'],
  ): Promise<void> {
    if (!user) return;

    const userData = await this.usersService.findById(user.id);
    if (userData) {
      socket.emit('users:profile', {
        user: this.usersService.toResponseDto(userData),
        timestamp: new Date(),
      });
    }

    if (user.role === UserRole.ADMIN) {
      const stats = await this.usersService.getStatistics();
      socket.emit('users:statistics', { stats, timestamp: new Date() });
    }
  }

  @SubscribeMessage('users:getProfile')
  async getProfile(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getRequiredUser(client);
    const userData = await this.usersService.findById(user.id);
    if (!userData) {
      throw new NotFoundException('Utilisateur non trouvé');
    }
    return this.usersService.toResponseDto(userData);
  }

  @SubscribeMessage('users:updateProfile')
  async updateProfile(
    @MessageBody() payload: UpdateProfilePayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    const result = await this.usersService.update(user.id, payload, user.role);

    this.emitToUser(user.id, 'users:profileUpdated', {
      userId: user.id,
      updatedAt: new Date(),
    });

    return result;
  }

  @SubscribeMessage('users:changePassword')
  async changePassword(
    @MessageBody() payload: ChangePasswordPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    await this.usersService.changePassword(
      user.id,
      payload.oldPassword,
      payload.newPassword,
    );

    this.emitToUser(user.id, 'users:passwordChanged', {
      userId: user.id,
      timestamp: new Date(),
    });

    return { message: 'Mot de passe changé avec succès' };
  }

  @SubscribeMessage('users:getMySessions')
  async getMySessions(@ConnectedSocket() client: AuthenticatedSocket) {
    const user = this.getRequiredUser(client);
    return this.usersService.getUserSessions(user.id);
  }

  @SubscribeMessage('users:revokeSession')
  async revokeSession(
    @MessageBody('sessionId') sessionId: string,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    await this.usersService.revokeSession(user.id, sessionId);

    const clientSessionId = (client.handshake.auth as { sessionId?: string })
      ?.sessionId;
    if (sessionId === clientSessionId) {
      client.emit('users:sessionRevoked', {
        message: 'Cette session a été révoquée',
      });
      client.disconnect();
    }

    return { success: true };
  }

  @SubscribeMessage('users:getOnlineStatus')
  getOnlineStatus(@MessageBody('userId') userId: string) {
    const isOnline = this.userSockets.has(userId);
    return { userId, isOnline, lastSeen: isOnline ? new Date() : null };
  }

  @SubscribeMessage('users:getAll')
  @Roles(UserRole.ADMIN)
  async getAllUsers(
    @MessageBody() payload: { page: number; limit: number },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    this.getRequiredUser(client);
    return this.usersService.findAll({
      page: payload?.page || 1,
      limit: payload?.limit || 10,
    });
  }

  @SubscribeMessage('users:getById')
  @Roles(UserRole.ADMIN)
  async getUserById(
    @MessageBody('id') id: string,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    this.getRequiredUser(client);
    const userData = await this.usersService.findById(id);
    if (!userData) {
      throw new NotFoundException('Utilisateur non trouvé');
    }
    return this.usersService.toResponseDto(userData);
  }

  @SubscribeMessage('users:updateStatus')
  @Roles(UserRole.ADMIN)
  async updateUserStatus(
    @MessageBody() payload: UpdateUserStatusPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const admin = this.getRequiredUser(client);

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

    this.emitToUser(payload.id, 'users:statusChangedByAdmin', {
      userId: payload.id,
      isActive: payload.isActive,
      reason: payload.reason,
      changedBy: admin.id,
    });
    this.emitToAdmins('users:statusChanged', {
      userId: payload.id,
      isActive: payload.isActive,
      changedBy: admin.id,
    });

    return result;
  }

  @SubscribeMessage('users:updateRole')
  @Roles(UserRole.ADMIN)
  async updateUserRole(
    @MessageBody() payload: UpdateUserRolePayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const admin = this.getRequiredUser(client);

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

    this.emitToUser(payload.id, 'users:roleChanged', {
      userId: payload.id,
      newRole: payload.role,
      changedBy: admin.id,
    });
    this.emitToAdmins('users:roleChanged', {
      userId: payload.id,
      newRole: payload.role,
      changedBy: admin.id,
    });

    return result;
  }

  @SubscribeMessage('users:delete')
  @Roles(UserRole.ADMIN)
  async deleteUser(
    @MessageBody('id') id: string,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const admin = this.getRequiredUser(client);

    if (id === admin.id) {
      throw new ForbiddenException(
        'Vous ne pouvez pas supprimer votre propre compte',
      );
    }

    await this.usersService.remove(id, admin.id);

    this.emitToAdmins('users:deleted', { userId: id, deletedBy: admin.id });
    this.disconnectUserSockets(id, 'Votre compte a été supprimé');

    return { success: true, message: 'Utilisateur supprimé' };
  }

  @SubscribeMessage('users:getOnline')
  @Roles(UserRole.ADMIN)
  getOnlineUsers(@ConnectedSocket() client: AuthenticatedSocket) {
    this.getRequiredUser(client);
    const onlineUsers = Array.from(this.userSockets.keys());
    return { onlineUsers, count: onlineUsers.length };
  }

  @SubscribeMessage('users:getStatistics')
  @Roles(UserRole.ADMIN)
  async getUserStatistics(@ConnectedSocket() client: AuthenticatedSocket) {
    this.getRequiredUser(client);
    return this.usersService.getStatistics();
  }

  @SubscribeMessage('users:suspend')
  @Roles(UserRole.ADMIN)
  async suspendUser(
    @MessageBody() payload: SuspendUserPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const admin = this.getRequiredUser(client);

    const result = await this.usersService.suspendUser(
      payload.id,
      new Date(payload.until),
      payload.reason,
      admin.id,
    );

    this.emitToUser(payload.id, 'users:suspended', {
      userId: payload.id,
      until: payload.until,
      reason: payload.reason,
    });
    this.emitToAdmins('users:suspended', {
      userId: payload.id,
      until: payload.until,
      reason: payload.reason,
      suspendedBy: admin.id,
    });

    this.disconnectUserSockets(
      payload.id,
      `Compte suspendu jusqu'au ${new Date(payload.until).toLocaleString()}`,
    );

    return result;
  }

  @SubscribeMessage('users:ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket): void {
    client.emit('users:pong', { timestamp: new Date() });
  }
}
