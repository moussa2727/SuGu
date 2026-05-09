// contacts.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  OnGatewayInit,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { UseGuards, Logger, UnauthorizedException } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { ContactsService } from './contacts.service';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Subscription } from 'rxjs';
import { AppEventsService } from '@/common/events/app-events.service';

@WebSocketGateway({
  namespace: '/contacts',
  cors: { origin: process.env['FRONTEND_URL'] },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class ContactsGateway
  // Fix: OnGatewayInit was missing from implements — NestJS detected afterInit
  // by name, but the contract was not enforced and the omission was misleading.
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(ContactsGateway.name);
  private realtimeSub?: Subscription;

  @WebSocketServer() server!: Server;

  constructor(
    private readonly contactsService: ContactsService,
    private readonly appEvents: AppEventsService,
  ) {}

  afterInit(_server: Server) {
    this.logger.log('Contacts WebSocket Gateway initialisé');

    this.realtimeSub?.unsubscribe();
    this.realtimeSub = this.appEvents.contacts$.subscribe((evt) => {
      switch (evt.type) {
        case 'contact:created':
          this.emitContactCreated(evt.contact, evt.unreadCount);
          break;
        case 'contact:responded':
          this.emitContactResponded(evt.contactId, evt.contact, evt.repliedToEmail);
          break;
        case 'contact:read':
          this.emitContactRead(evt.contactId, evt.unreadCount);
          break;
        case 'contacts:all_read':
          this.emitContactsAllRead(evt.count);
          break;
        case 'contact:deleted':
          this.emitContactDeleted(evt.contactId, evt.permanent, evt.unreadCount);
          break;
        case 'contacts:statistics_updated':
          this.emitStatisticsUpdated(evt.statistics);
          break;
      }
    });
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connecté: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client déconnecté: ${client.id}`);
  }

  // Fix: cleanup subscription on shutdown to avoid memory leaks
  beforeApplicationShutdown(): void {
    this.realtimeSub?.unsubscribe();
  }

  private getUserFromSocket(client: Socket): {
    id: string;
    email: string;
    role: UserRole;
  } {
    const user = (client as unknown as { user: { id: string; email: string; role: UserRole } }).user;
    if (!user) {
      throw new UnauthorizedException('Utilisateur non authentifié');
    }
    return user;
  }

  // ==================== MESSAGE HANDLERS ====================

  @SubscribeMessage('get-unread-count')
  @Roles(UserRole.ADMIN)
  async handleGetUnreadCount(@ConnectedSocket() client: Socket) {
    // Fix: getUserFromSocket result was assigned but never used — removed unused variable
    this.getUserFromSocket(client);
    const result = await this.contactsService.getUnreadCount();
    client.emit('unread-count-update', result);
    return result;
  }

  @SubscribeMessage('get-statistics')
  @Roles(UserRole.ADMIN)
  async handleGetStatistics(@ConnectedSocket() client: Socket) {
    // Fix: same — result was assigned to `user` but never used
    this.getUserFromSocket(client);
    return this.contactsService.getStatistics();
  }

  @SubscribeMessage('subscribe-contacts')
  @Roles(UserRole.ADMIN)
  async handleSubscribe(@ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    client.join('admins');
    client.join('contacts-live');
    client.emit('subscribed', { channel: 'contacts-live', timestamp: new Date() });
    this.logger.log(`Admin ${user.email} subscribed to contacts-live`);
    return { success: true };
  }

  @SubscribeMessage('unsubscribe-contacts')
  @Roles(UserRole.ADMIN)
  async handleUnsubscribe(@ConnectedSocket() client: Socket) {
    client.leave('contacts-live');
    client.emit('unsubscribed', { channel: 'contacts-live', timestamp: new Date() });
    return { success: true };
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('pong', { timestamp: new Date() });
  }

  // ==================== EMIT HELPERS ====================

  private emitContactCreated(contact: unknown, unreadCount: number): void {
    if (!this.server) return;
    this.server.to('admins').to('contacts-live').emit('contact:created', {
      contact,
      unreadCount,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: contact:created`);
  }

  private emitContactResponded(contactId: string, contact: unknown, repliedToEmail: string): void {
    if (!this.server) return;
    this.server.to('admins').to('contacts-live').emit('contact:responded', {
      contactId,
      contact,
      repliedToEmail,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: contact:responded pour ${contactId}`);
  }

  private emitContactRead(contactId: string, unreadCount: number): void {
    if (!this.server) return;
    this.server.to('admins').to('contacts-live').emit('contact:read', {
      contactId,
      unreadCount,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: contact:read pour ${contactId}`);
  }

  private emitContactsAllRead(count: number): void {
    if (!this.server) return;
    this.server.to('admins').to('contacts-live').emit('contacts:all_read', {
      count,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: contacts:all_read (${count} messages)`);
  }

  private emitContactDeleted(contactId: string, permanent: boolean, unreadCount: number): void {
    if (!this.server) return;
    this.server.to('admins').to('contacts-live').emit('contact:deleted', {
      contactId,
      permanent,
      unreadCount,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: contact:deleted pour ${contactId}`);
  }

  private emitStatisticsUpdated(statistics: {
    total: number;
    unread: number;
    responded: number;
    pending: number;
    responseRate: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
  }): void {
    if (!this.server) return;
    this.server.to('admins').to('contacts-live').emit('statistics:updated', {
      statistics,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: statistics:updated`);
  }
}