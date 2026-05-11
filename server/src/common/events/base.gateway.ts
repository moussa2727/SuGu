// base.gateway.ts
// common/events/base.gateway.ts
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger, UnauthorizedException, Inject } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import {
  Observable,
  Subject,
  ReplaySubject,
  Subscription,
  firstValueFrom,
  timeout,
} from 'rxjs';
import { filter } from 'rxjs/operators';
import { UserRole } from '@prisma/client';
import {
  AppEventsService,
  ProductsRealtimeEvent,
  OrdersRealtimeEvent,
  SalesRealtimeEvent,
  StockRealtimeEvent,
  ReviewsRealtimeEvent,
  CategoriesRealtimeEvent,
  ContactsRealtimeEvent,
  CompanyRealtimeEvent,
} from './app-events.service';
import { CurrentUser } from '@/interfaces/current-user.interface';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface AuthenticatedSocket extends Socket {
  user: {
    id: string;
    email: string;
    role: UserRole;
    managerProfileId?: string | null;
    isActive?: boolean;
    isDeleted?: boolean;
  };
}

export interface GatewayConfig {
  namespace: string;
  verboseLogging?: boolean;
  initialDataTimeout?: number;
  autoRooms?: Partial<Record<UserRole, string[]>>;
  allowUnauthenticated?: boolean;
}

/**
 * Configuration de routage pour un type d'événement
 */
export interface EventRoutingConfig<T = any> {
  /** Récupérer l'ID du manager concerné */
  getManagerId?: (event: T) => string | null;
  /** Récupérer l'ID du client concerné */
  getClientId?: (event: T) => string | null;
  /** Récupérer l'ID de l'entité (produit, commande, etc.) */
  getEntityId?: (event: T) => string | null;
  /** Type d'entité pour la room (ex: 'product', 'order') */
  getEntityType?: (event: T) => string;
  /** Rooms supplémentaires */
  additionalRooms?: string[];
  /** Ne pas envoyer aux admins */
  skipAdmins?: boolean;
  /** Ne pas envoyer aux managers */
  skipManagers?: boolean;
  /** Ne pas envoyer au client */
  skipClient?: boolean;
}

export interface GatewayInitialState {
  config?: Record<string, any>;
  tree?: unknown[];
  cart?: unknown;
  updatedAt: Date;
}

// ============================================================================
// CLASSE DE BASE
// ============================================================================

export abstract class BaseGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  protected server!: Server;

  protected readonly logger: Logger;
  protected readonly subscriptions = new Subscription();

  protected readonly stateCache = new ReplaySubject<GatewayInitialState>(1);
  protected readonly eventBus = new Subject<any>();

  protected userSockets = new Map<string, Set<string>>();
  protected socketUsers = new Map<string, AuthenticatedSocket['user']>();
  protected isInitialized = false;
  protected startTime: number;

  // Heartbeat interval
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private readonly HEARTBEAT_INTERVAL_MS = 30000;

  // ==========================================================================
  // UTILITAIRES POUR LES CLASSES FILLES
  // ==========================================================================

  constructor(
    protected readonly config: GatewayConfig,
    @Inject(AppEventsService) protected readonly appEvents: AppEventsService,
  ) {
    this.logger = new Logger(`${config.namespace}Gateway`);
    this.startTime = Date.now();
  }

  // ==========================================================================
  // LIFECYCLE HOOKS
  // ==========================================================================

  afterInit(server: Server): void {
    this.server = server;
    this.isInitialized = true;
    this.setupEventSubscriptions();
    this.setupHeartbeat();
    this.logger.log(
      `Gateway initialisé sur namespace: ${this.config.namespace}`,
    );
  }

  async handleConnection(client: Socket): Promise<void> {
    const socket = client as AuthenticatedSocket;

    try {
      const user = this.getUserFromSocket(socket);

      if (!user) {
        if (this.config.allowUnauthenticated) {
          await this.joinPublicRoom(socket);
          this.logger.debug(
            `Client non authentifié connecté: ${socket.id} (lecture seule)`,
          );
        } else {
          this.logger.warn(`Client non authentifié rejeté: ${socket.id}`);
          socket.disconnect(true);
          return;
        }
      } else {
        await this.joinUserRooms(socket, user);
        this.registerUserSocket(socket.id, user);
        await this.sendInitialData(socket, user);
        this.logger.log(
          `Client authentifié: ${socket.id} | User: ${this.maskId(user.id)} (${user.role})`,
        );
      }

      this.emitConnectionStatus(socket, user, true);
    } catch (error) {
      this.logger.error(`Erreur lors de la connexion de ${socket.id}:`, error);
      if (!this.config.allowUnauthenticated) {
        socket.disconnect(true);
      }
    }
  }

  // base.gateway.ts
  protected buildCurrentUser(user: AuthenticatedSocket['user']): CurrentUser {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      managerProfileId: user.managerProfileId ?? '',
      firstName: '',
      lastName: '',
      phone: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: user.isActive ?? true,
      isDeleted: user.isDeleted ?? false,
    };
  }

  handleDisconnect(client: Socket): void {
    const socket = client as AuthenticatedSocket;
    const user = this.getUserFromSocket(socket);

    if (user) {
      this.unregisterUserSocket(socket.id, user.id);
      this.emitConnectionStatus(socket, user, false);
      this.logger.debug(
        `Client déconnecté: ${socket.id} | User: ${this.maskId(user.id)}`,
      );
    } else {
      this.logger.debug(`Client déconnecté: ${socket.id} (non authentifié)`);
    }
  }

  // ==========================================================================
  // GESTION DES ROOMS
  // ==========================================================================

  protected async joinUserRooms(
    socket: AuthenticatedSocket,
    user: AuthenticatedSocket['user'],
  ): Promise<void> {
    const rooms: string[] = [];

    const userRoom = `user:${user.id}`;
    await socket.join(userRoom);
    rooms.push(userRoom);

    const roleRoom = `role:${user.role}`;
    await socket.join(roleRoom);
    rooms.push(roleRoom);

    if (user.role === UserRole.ADMIN) {
      await socket.join('admins');
      rooms.push('admins');
    }

    if (user.managerProfileId) {
      const managerRoom = `manager:${user.managerProfileId}`;
      await socket.join(managerRoom);
      rooms.push(managerRoom);

      const companyRoom = `company:${user.managerProfileId}`;
      await socket.join(companyRoom);
      rooms.push(companyRoom);
    }

    if (this.config.autoRooms && user.role in this.config.autoRooms) {
      const customRooms = this.config.autoRooms[user.role];
      if (customRooms) {
        for (const room of customRooms) {
          await socket.join(room);
          rooms.push(room);
        }
      }
    }

    await this.joinPublicRoom(socket);
    rooms.push('public');

    if (this.config.verboseLogging) {
      this.logger.debug(
        `Client ${socket.id} a rejoint les rooms: ${rooms.join(', ')}`,
      );
    }
  }

  protected async joinPublicRoom(socket: AuthenticatedSocket): Promise<void> {
    await socket.join('public');
  }

  protected registerUserSocket(
    socketId: string,
    user: AuthenticatedSocket['user'],
  ): void {
    this.socketUsers.set(socketId, user);
    if (!this.userSockets.has(user.id)) {
      this.userSockets.set(user.id, new Set());
    }
    this.userSockets.get(user.id)!.add(socketId);
  }

  protected unregisterUserSocket(socketId: string, userId: string): void {
    this.socketUsers.delete(socketId);
    const userSockets = this.userSockets.get(userId);
    if (userSockets) {
      userSockets.delete(socketId);
      if (userSockets.size === 0) {
        this.userSockets.delete(userId);
      }
    }
  }

  // ==========================================================================
  // MÉTHODES D'ÉMISSION (pour les classes filles)
  // ==========================================================================

  protected emitToUser(
    userId: string,
    event: string,
    data: Record<string, any>,
  ): void {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit(event, {
      ...data,
      _meta: { timestamp: new Date(), targetUserId: userId },
    });
  }

  protected emitToManager(
    managerId: string,
    event: string,
    data: Record<string, any>,
  ): void {
    if (!this.server) return;
    this.server.to(`manager:${managerId}`).emit(event, {
      ...data,
      _meta: { timestamp: new Date(), targetManagerId: managerId },
    });
    this.server.to(`company:${managerId}`).emit(event, {
      ...data,
      _meta: { timestamp: new Date(), targetManagerId: managerId },
    });
  }

  protected emitToAdmins(event: string, data: Record<string, any>): void {
    if (!this.server) return;
    this.server.to('admins').emit(event, {
      ...data,
      _meta: { timestamp: new Date(), target: 'admins' },
    });
  }

  protected emitToRole(
    role: UserRole,
    event: string,
    data: Record<string, any>,
  ): void {
    if (!this.server) return;
    this.server.to(`role:${role}`).emit(event, {
      ...data,
      _meta: { timestamp: new Date(), targetRole: role },
    });
  }

  protected broadcast(
    event: string,
    data: Record<string, any>,
    excludeSocketId?: string,
  ): void {
    if (!this.server) return;
    if (excludeSocketId) {
      this.server.except(excludeSocketId).emit(event, {
        ...data,
        _meta: { timestamp: new Date(), broadcast: true },
      });
    } else {
      this.server.emit(event, {
        ...data,
        _meta: { timestamp: new Date(), broadcast: true },
      });
    }
  }

  /**
   * Méthode générique pour émettre un événement basé sur la configuration de routage
   */
  protected emitWithRouting<T>(
    eventName: string,
    data: T,
    config: EventRoutingConfig<T>,
  ): void {
    if (!this.server) return;

    const rooms: string[] = ['public'];

    // Client
    if (!config.skipClient && config.getClientId) {
      const clientId = config.getClientId(data);
      if (clientId) rooms.push(`user:${clientId}`);
    }

    // Manager
    if (!config.skipManagers && config.getManagerId) {
      const managerId = config.getManagerId(data);
      if (managerId) {
        rooms.push(`manager:${managerId}`);
        rooms.push(`company:${managerId}`);
      }
    }

    // Entité spécifique
    if (config.getEntityId && config.getEntityType) {
      const entityId = config.getEntityId(data);
      const entityType = config.getEntityType(data);
      if (entityId) rooms.push(`${entityType}:${entityId}`);
    }

    // Admins
    if (!config.skipAdmins) rooms.push('admins');

    // Rooms supplémentaires
    if (config.additionalRooms) rooms.push(...config.additionalRooms);

    const uniqueRooms = [...new Set(rooms)].filter((r) => r);

    const enrichedData = {
      ...data,
      _meta: { timestamp: new Date(), event: eventName },
    };

    for (const room of uniqueRooms) {
      this.server.to(room).emit(eventName, {
        ...enrichedData,
        _meta: { ...enrichedData._meta, room },
      });
    }

    if (this.config.verboseLogging) {
      this.logger.debug(`Émis ${eventName} vers: ${uniqueRooms.join(', ')}`);
    }
  }

  // ==========================================================================
  // HEARTBEAT & MONITORING
  // ==========================================================================

  protected setupHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      if (this.server) {
        this.server.emit('heartbeat', {
          timestamp: Date.now(),
          namespace: this.config.namespace,
        });
      }
    }, this.HEARTBEAT_INTERVAL_MS);
  }

  /**
   * Récupère les métriques du gateway
   */
  getMetrics(): {
    namespace: string;
    connections: number;
    totalSockets: number;
    uptime: number;
    isInitialized: boolean;
  } {
    let totalSockets = 0;
    for (const sockets of this.userSockets.values()) {
      totalSockets += sockets.size;
    }

    return {
      namespace: this.config.namespace,
      connections: this.userSockets.size,
      totalSockets,
      uptime: Date.now() - this.startTime,
      isInitialized: this.isInitialized,
    };
  }

  // ==========================================================================
  // UTILITAIRES POUR LES CLASSES FILLES
  // ==========================================================================

  /**
   * Récupère le managerProfileId de manière sécurisée
   */
  protected getManagerProfileId(
    user: AuthenticatedSocket['user'],
  ): string | undefined {
    return user.managerProfileId ?? undefined;
  }

  /**
   * Vérifie si l'utilisateur a accès aux données d'un manager spécifique
   */
  protected hasManagerAccess(
    user: AuthenticatedSocket['user'],
    targetManagerId: string,
  ): boolean {
    if (user.role === UserRole.ADMIN) return true;
    return user.managerProfileId === targetManagerId;
  }

  /**
   * Émet une erreur formatée à un client spécifique
   */
  protected emitError(
    socket: AuthenticatedSocket,
    message: string,
    code?: string,
  ): void {
    socket.emit('error', {
      message,
      code: code || 'UNKNOWN_ERROR',
      timestamp: new Date().toISOString(),
      namespace: this.config.namespace,
    });
  }

  /**
   * Émet une notification à un client spécifique
   */
  protected emitNotification(
    socket: AuthenticatedSocket,
    title: string,
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' = 'info',
  ): void {
    socket.emit('notification', {
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
    });
  }

  // ==========================================================================
  // ABSTRACTION POUR L'ABONNEMENT AUX ÉVÉNEMENTS
  // ==========================================================================

  /**
   * Configure les abonnements à AppEventsService
   * Les classes filles doivent appeler les méthodes onXxxEvent()
   */
  protected setupEventSubscriptions(): void {
    // Abonnements produits
    this.addSubscription(this.appEvents.products$, (event) =>
      this.onProductEvent(event),
    );
    this.addSubscription(this.appEvents.orders$, (event) =>
      this.onOrderEvent(event),
    );
    this.addSubscription(this.appEvents.sales$, (event) =>
      this.onSaleEvent(event),
    );
    this.addSubscription(this.appEvents.stock$, (event) =>
      this.onStockEvent(event),
    );
    this.addSubscription(this.appEvents.reviews$, (event) =>
      this.onReviewEvent(event),
    );
    this.addSubscription(this.appEvents.categories$, (event) =>
      this.onCategoryEvent(event),
    );
    this.addSubscription(this.appEvents.contacts$, (event) =>
      this.onContactEvent(event),
    );
    this.addSubscription(this.appEvents.company$, (event) =>
      this.onCompanyEvent(event),
    );
  }

  /**
   * À surcharger pour gérer les événements produits spécifiques au namespace
   */
  protected onProductEvent(event: ProductsRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  /**
   * À surcharger pour gérer les événements commandes spécifiques au namespace
   */
  protected onOrderEvent(event: OrdersRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  /**
   * À surcharger pour gérer les événements ventes spécifiques au namespace
   */
  protected onSaleEvent(event: SalesRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  /**
   * À surcharger pour gérer les événements stock spécifiques au namespace
   */
  protected onStockEvent(event: StockRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  /**
   * À surcharger pour gérer les événements reviews spécifiques au namespace
   */
  protected onReviewEvent(event: ReviewsRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  /**
   * À surcharger pour gérer les événements catégories spécifiques au namespace
   */
  protected onCategoryEvent(event: CategoriesRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  /**
   * À surcharger pour gérer les événements contacts spécifiques au namespace
   */
  protected onContactEvent(event: ContactsRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  /**
   * À surcharger pour gérer les événements company spécifiques au namespace
   */
  protected onCompanyEvent(event: CompanyRealtimeEvent): void {
    // À implémenter dans les classes filles
  }

  // ==========================================================================
  // UTILITAIRES
  // ==========================================================================

  protected addSubscription<T>(
    source: Observable<T>,
    handler: (value: T) => void,
  ): Subscription {
    const sub = source.subscribe({
      next: handler,
      error: (err) => this.logger.error(`Erreur dans subscription:`, err),
    });
    this.subscriptions.add(sub);
    return sub;
  }

  protected async waitForValue<T>(
    source: Observable<T>,
    predicate: (value: T) => boolean,
    timeoutMs: number = 5000,
  ): Promise<T | null> {
    try {
      return await firstValueFrom(
        source.pipe(filter(predicate), timeout(timeoutMs)),
      );
    } catch {
      return null;
    }
  }

  protected updateState(updates: Partial<GatewayInitialState>): void {
    this.stateCache.next({
      updatedAt: new Date(),
      ...updates,
    });
  }

  protected async getCurrentState(): Promise<GatewayInitialState | null> {
    try {
      return await firstValueFrom(this.stateCache.pipe(timeout(1000)));
    } catch {
      return null;
    }
  }

  protected async sendInitialData(
    socket: AuthenticatedSocket,
    user: AuthenticatedSocket['user'] | null,
  ): Promise<void> {
    // À implémenter dans les classes filles
    // Par défaut, on envoie juste un message de connexion réussie
    socket.emit('connected', {
      namespace: this.config.namespace,
      userId: user?.id,
      role: user?.role,
      timestamp: new Date().toISOString(),
    });
  }

  protected getUserFromSocket(
    socket: AuthenticatedSocket,
  ): AuthenticatedSocket['user'] | null {
    return socket.user ?? null;
  }

  protected getRequiredUser(
    socket: AuthenticatedSocket,
  ): AuthenticatedSocket['user'] {
    const user = this.getUserFromSocket(socket);
    if (!user) throw new UnauthorizedException('Utilisateur non authentifié');
    return user;
  }

  protected assertRole(
    socket: AuthenticatedSocket,
    allowedRoles: UserRole[],
  ): AuthenticatedSocket['user'] {
    const user = this.getRequiredUser(socket);
    if (!allowedRoles.includes(user.role)) {
      throw new UnauthorizedException(
        `Rôle requis: ${allowedRoles.join(', ')}`,
      );
    }
    return user;
  }

  protected assertManagerAccess(
    socket: AuthenticatedSocket,
    targetManagerId: string,
  ): AuthenticatedSocket['user'] {
    const user = this.getRequiredUser(socket);
    if (!this.hasManagerAccess(user, targetManagerId)) {
      throw new UnauthorizedException(
        'Accès non autorisé aux données de ce manager',
      );
    }
    return user;
  }

  protected emitConnectionStatus(
    socket: AuthenticatedSocket,
    user: AuthenticatedSocket['user'] | null,
    isConnected: boolean,
  ): void {
    if (!this.server) return;
    this.server.to('admins').emit('gateway:connection_status', {
      socketId: socket.id,
      userId: user?.id ?? null,
      userRole: user?.role ?? null,
      isConnected,
      timestamp: new Date(),
      namespace: this.config.namespace,
    });
  }

  protected maskId(id: string): string {
    if (!id || id.length <= 6) return '***';
    return `${id.substring(0, 3)}***${id.substring(id.length - 3)}`;
  }

  protected maskEmail(email: string): string {
    if (!email) return '***';
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 3) return `***@${domain}`;
    return `${localPart.substring(0, 2)}***${localPart.charAt(localPart.length - 1)}@${domain}`;
  }

  getConnectionStats(): {
    totalConnections: number;
    uniqueUsers: number;
    userSockets: Map<string, Set<string>>;
  } {
    let totalSockets = 0;
    for (const sockets of this.userSockets.values()) {
      totalSockets += sockets.size;
    }
    return {
      totalConnections: totalSockets,
      uniqueUsers: this.userSockets.size,
      userSockets: this.userSockets,
    };
  }

  protected disconnectUserSockets(userId: string, reason?: string): void {
    const sockets = this.userSockets.get(userId);
    if (sockets) {
      for (const socketId of sockets) {
        const socket = this.server?.sockets.sockets.get(socketId);
        if (socket) {
          socket.emit('forced_disconnect', {
            reason: reason || 'Session terminée',
          });
          socket.disconnect(true);
        }
      }
      this.userSockets.delete(userId);
    }
  }

  protected disconnectManagerSockets(managerId: string, reason?: string): void {
    if (!this.server) return;
    const room = `manager:${managerId}`;
    const sockets = this.server.sockets.adapter.rooms.get(room);
    if (sockets) {
      for (const socketId of sockets) {
        const socket = this.server.sockets.sockets.get(socketId);
        if (socket) {
          socket.emit('forced_disconnect', { reason });
          socket.disconnect(true);
        }
      }
    }
  }

  async onApplicationShutdown(signal?: string): Promise<void> {
    this.logger.log(
      `Arrêt du gateway ${this.config.namespace}${signal ? ` (signal: ${signal})` : ''}`,
    );

    // Nettoyer l'intervalle heartbeat
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    this.subscriptions.unsubscribe();
    this.stateCache.complete();
    this.eventBus.complete();
    this.userSockets.clear();
    this.socketUsers.clear();
    this.isInitialized = false;
  }
}
