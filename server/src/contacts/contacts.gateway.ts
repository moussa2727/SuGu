// contacts.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { RespondContactDto } from './dto';
import { UserRole } from '@prisma/client';
import {
  AppEventsService,
  ContactsRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';

@WebSocketGateway({
  namespace: '/contacts',
  cors: { origin: process.env['FRONTEND_URL'], credentials: true },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtGuard, RolesGuard)
export class ContactsGateway extends baseGateway.BaseGateway {
  constructor(
    private readonly contactsService: ContactsService,
    appEvents: AppEventsService,
  ) {
    super({ namespace: '/contacts', verboseLogging: false }, appEvents);
  }

  // ── AppEvents handler ──────────────────────────────────────────────────────

  protected override onContactEvent(evt: ContactsRealtimeEvent): void {
    switch (evt.type) {
      case 'contact:created':
        this.emitToAdmins('contact:created', {
          contact: evt.contact,
          unreadCount: evt.unreadCount,
        });
        break;

      case 'contact:responded':
        this.emitToAdmins('contact:responded', {
          contactId: evt.contactId,
          contact: evt.contact,
          repliedToEmail: evt.repliedToEmail,
        });
        break;

      case 'contact:read':
        this.emitToAdmins('contact:read', {
          contactId: evt.contactId,
          unreadCount: evt.unreadCount,
        });
        break;

      case 'contacts:all_read':
        this.emitToAdmins('contacts:all_read', {
          count: evt.count,
        });
        break;

      case 'contact:deleted':
        this.emitToAdmins('contact:deleted', {
          contactId: evt.contactId,
          permanent: evt.permanent,
          unreadCount: evt.unreadCount,
        });
        break;

      case 'contacts:statistics_updated':
        this.emitToAdmins('statistics:updated', {
          statistics: evt.statistics,
        });
        break;
    }
  }

  // ── Room assignment override ───────────────────────────────────────────────

  protected override async joinUserRooms(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'],
  ): Promise<void> {
    await super.joinUserRooms(socket, user);

    // Les admins rejoignent automatiquement la room contacts
    if (user.role === UserRole.ADMIN) {
      await socket.join('contacts-live');
    }
  }

  // ── sendInitialData ────────────────────────────────────────────────────────

  protected override async sendInitialData(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'] | null,
  ): Promise<void> {
    if (user?.role === UserRole.ADMIN) {
      const [unreadCount, statistics] = await Promise.all([
        this.contactsService.getUnreadCount(),
        this.contactsService.getStatistics(user.id),
      ]);

      socket.emit('unread-count-update', unreadCount);
      socket.emit('statistics:updated', { statistics, timestamp: new Date() });
    }
  }

  // ── Message handlers ───────────────────────────────────────────────────────

  @SubscribeMessage('get-unread-count')
  @Roles(UserRole.ADMIN)
  async handleGetUnreadCount(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const result = await this.contactsService.getUnreadCount();
    client.emit('unread-count-update', result);
    return result;
  }

  @SubscribeMessage('get-statistics')
  @Roles(UserRole.ADMIN)
  async handleGetStatistics(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.contactsService.getStatistics(user.id);
  }

  @SubscribeMessage('subscribe-contacts')
  @Roles(UserRole.ADMIN)
  async handleSubscribe(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    await client.join('contacts-live');
    client.emit('subscribed', {
      channel: 'contacts-live',
      timestamp: new Date(),
    });
    this.logger.log(`Admin ${user.email} subscribed to contacts-live`);
    return { success: true };
  }

  @SubscribeMessage('unsubscribe-contacts')
  @Roles(UserRole.ADMIN)
  async handleUnsubscribe(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ) {
    await client.leave('contacts-live');
    client.emit('unsubscribed', {
      channel: 'contacts-live',
      timestamp: new Date(),
    });
    return { success: true };
  }

  @SubscribeMessage('respond-contact')
  @Roles(UserRole.ADMIN)
  async handleRespondContact(
    @MessageBody() data: { id: string; dto: RespondContactDto },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; contact?: any; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      const contact = await this.contactsService.respond(
        data.id,
        data.dto,
        user.id,
      );
      return { success: true, contact };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('mark-read')
  @Roles(UserRole.ADMIN)
  async handleMarkRead(
    @MessageBody() data: { id: string; isRead: boolean },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; contact?: any; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      const contact = await this.contactsService.markAsRead(
        data.id,
        data.isRead,
        user.id,
      );
      return { success: true, contact };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('mark-all-read')
  @Roles(UserRole.ADMIN)
  async handleMarkAllRead(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      const result = await this.contactsService.markAllAsRead(user.id);
      return { success: true, count: result.count };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('delete-contact')
  @Roles(UserRole.ADMIN)
  async handleDeleteContact(
    @MessageBody() data: { id: string; permanent?: boolean },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      await this.contactsService.remove(
        data.id,
        user.id,
        data.permanent || false,
      );
      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', { timestamp: new Date() });
  }
}
