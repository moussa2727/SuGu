import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { JwtService } from '@nestjs/jwt';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';
import { UserRole } from '@prisma/client';
import { Category } from '@prisma/client';
import { Subscription } from 'rxjs';
import { AppEventsService } from '@/common/events/app-events.service';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: UserRole;
  managerProfileId?: string;
}

interface CategoryEventPayload {
  category?: Category;
  categories?: Category[];
  tree?: unknown[];
  id?: string;
  orders?: { id: string; sortOrder: number }[];
  userId?: string;
  timestamp?: Date;
}

@WebSocketGateway({
  namespace: 'categories',
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class CategoriesGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(CategoriesGateway.name);

  private connectedUsers = new Map<string, Set<string>>();
  private userSockets = new Map<string, AuthenticatedSocket>();
  private realtimeSub?: Subscription;

  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly jwtService: JwtService,
    private readonly appEvents: AppEventsService,
  ) {}

  afterInit(_server: Server) {
    this.logger.log('Categories WebSocket Gateway initialized');

    // Brancher les événements métier (service) -> websocket (gateway)
    this.realtimeSub?.unsubscribe();
    this.realtimeSub = this.appEvents.categories$.subscribe(
      async (evt) => {
        switch (evt.type) {
          case 'category:created':
            this.emitCategoryCreated(evt.category as Category, evt.userId);
            break;
          case 'category:updated':
            this.emitCategoryUpdated(evt.category as Category, evt.userId);
            break;
          case 'category:deleted':
            this.emitCategoryDeleted(evt.categoryId as string, evt.userId);
            break;
          case 'tree:reordered':
            this.emitTreeReordered(evt.tree as unknown[], evt.userId);
            break;
        }
      },
    );
  }

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        client.handshake.auth.token ||
        client.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        throw new UnauthorizedException('Token manquant');
      }

      const payload = this.jwtService.verify(token);
      client.userId = payload.sub;
      client.userRole = payload.role;
      client.managerProfileId = payload.managerProfileId;

      this.userSockets.set(client.id, client);
      await this.joinAppropriateRooms(client);

      this.logger.log(
        `Client connecté: ${client.id} (User: ${client.userId}, Role: ${client.userRole})`,
      );

      await this.sendInitialData(client);
    } catch (_error) {
      this.logger.error(
        `Erreur d'authentification pour ${client.id}:`,
        _error instanceof Error ? _error.message : String(_error),
      );
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.userSockets.delete(client.id);
    this.removeFromAllRooms(client);
    this.logger.log(`Client déconnecté: ${client.id}`);
  }

  // ==================== GESTION DES ROOMS ====================

  private async joinAppropriateRooms(client: AuthenticatedSocket) {
    //  Room publique pour tous les utilisateurs (catégories actives)
    await client.join('categories:public');

    //  Room pour les managers/admins (accès catégories inactives)
    if (
      client.userRole === UserRole.ADMIN ||
      client.userRole === UserRole.MANAGER
    ) {
      await client.join('categories:admin');
    }

    // Room spécifique au manager
    if (client.managerProfileId) {
      await client.join(`manager:${client.managerProfileId}`);
    }

    this.addUserToRoom('categories:public', client.id);
    if (
      client.userRole === UserRole.ADMIN ||
      client.userRole === UserRole.MANAGER
    ) {
      this.addUserToRoom('categories:admin', client.id);
    }
  }

  private removeFromAllRooms(client: AuthenticatedSocket) {
    this.connectedUsers.forEach((users, room) => {
      users.delete(client.id);
      if (users.size === 0) {
        this.connectedUsers.delete(room);
      }
    });
  }

  private addUserToRoom(room: string, socketId: string) {
    if (!this.connectedUsers.has(room)) {
      this.connectedUsers.set(room, new Set());
    }
    this.connectedUsers.get(room)?.add(socketId);
  }

  // ==================== MESSAGES CLIENTS ====================

  @SubscribeMessage('getCategories')
  async handleGetCategories(@ConnectedSocket() client: AuthenticatedSocket) {
    try {
      //  Selon le rôle, retourne les catégories actives ou toutes
      let categories;
      if (
        client.userRole === UserRole.ADMIN ||
        client.userRole === UserRole.MANAGER
      ) {
        categories = await this.categoriesService.findAllForManager();
      } else {
        categories = await this.categoriesService.findAll();
      }

      client.emit('categories:loaded', {
        categories,
        timestamp: new Date(),
      });
    } catch (_error) {
      client.emit('error', {
        message: 'Erreur lors du chargement des catégories',
      });
    }
  }

  @SubscribeMessage('getTree')
  async handleGetTree(@ConnectedSocket() client: AuthenticatedSocket) {
    try {
      //  Selon le rôle, retourne l'arbre actif ou complet
      let tree;
      if (
        client.userRole === UserRole.ADMIN ||
        client.userRole === UserRole.MANAGER
      ) {
        tree = await this.categoriesService.getFullTree();
      } else {
        tree = await this.categoriesService.getTree();
      }

      client.emit('tree:loaded', {
        tree,
        timestamp: new Date(),
      });
    } catch (_error) {
      client.emit('error', {
        message: "Erreur lors du chargement de l'arborescence",
      });
    }
  }

  @SubscribeMessage('createCategory')
  async handleCreateCategory(
    @MessageBody() createDto: CreateCategoryDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<{ success: boolean; category?: any; error?: string }> {
    try {
      //  ADMIN uniquement
      if (client.userRole !== UserRole.ADMIN) {
        throw new UnauthorizedException(
          'Seuls les administrateurs peuvent créer des catégories',
        );
      }

      const category = await this.categoriesService.create(createDto);

      this.broadcastCategoryEvent('category:created', { category }, client);

      this.server.to('categories:admin').emit('admin:category:created', {
        category,
        createdBy: client.userId,
        timestamp: new Date(),
      });

      return { success: true, category };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('updateCategory')
  async handleUpdateCategory(
    @MessageBody() data: { id: string; updateDto: UpdateCategoryDto },
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<{ success: boolean; category?: any; error?: string }> {
    try {
      //  ADMIN uniquement
      if (client.userRole !== UserRole.ADMIN) {
        throw new UnauthorizedException(
          'Seuls les administrateurs peuvent modifier des catégories',
        );
      }

      const { id, updateDto } = data;
      const category = await this.categoriesService.update(id, updateDto);

      this.broadcastCategoryEvent('category:updated', { category }, client);

      this.server.to('categories:admin').emit('admin:category:updated', {
        category,
        updatedBy: client.userId,
        timestamp: new Date(),
      });

      return { success: true, category };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('deleteCategory')
  async handleDeleteCategory(
    @MessageBody() data: { id: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      //  ADMIN uniquement
      if (client.userRole !== UserRole.ADMIN) {
        throw new UnauthorizedException(
          'Seuls les administrateurs peuvent supprimer des catégories',
        );
      }

      const { id } = data;
      await this.categoriesService.remove(id);

      this.broadcastCategoryEvent('category:deleted', { id }, client);

      this.server.to('categories:admin').emit('admin:category:deleted', {
        id,
        deletedBy: client.userId,
        timestamp: new Date(),
      });

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('reorderCategories')
  async handleReorderCategories(
    @MessageBody() data: { orders: { id: string; sortOrder: number }[] },
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      //  ADMIN uniquement
      if (client.userRole !== UserRole.ADMIN) {
        throw new UnauthorizedException(
          'Seuls les administrateurs peuvent réordonner les catégories',
        );
      }

      const { orders } = data;
      await this.categoriesService.reorder(orders);

      this.broadcastCategoryEvent('categories:reordered', { orders }, client);

      const tree = await this.categoriesService.getFullTree();
      this.server.to('categories:public').emit('tree:updated', {
        tree,
        timestamp: new Date(),
      });

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      client.emit('error', { message: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('subscribeToCategory')
  async handleSubscribeToCategory(
    @MessageBody() data: { categoryId: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const { categoryId } = data;
    await client.join(`category:${categoryId}`);

    client.emit('subscribed:category', { categoryId });
    this.logger.log(`Client ${client.id} abonné à la catégorie ${categoryId}`);
  }

  @SubscribeMessage('unsubscribeFromCategory')
  async handleUnsubscribeFromCategory(
    @MessageBody() data: { categoryId: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const { categoryId } = data;
    await client.leave(`category:${categoryId}`);

    client.emit('unsubscribed:category', { categoryId });
    this.logger.log(
      `Client ${client.id} désabonné de la catégorie ${categoryId}`,
    );
  }

  // ==================== UTILITAIRES ====================

  private async sendInitialData(client: AuthenticatedSocket) {
    try {
      //  Envoi des catégories selon le rôle
      let categories;
      let tree;

      if (
        client.userRole === UserRole.ADMIN ||
        client.userRole === UserRole.MANAGER
      ) {
        categories = await this.categoriesService.findAllForManager();
        tree = await this.categoriesService.getFullTree();
      } else {
        categories = await this.categoriesService.findAll();
        tree = await this.categoriesService.getTree();
      }

      client.emit('categories:loaded', { categories, timestamp: new Date() });
      client.emit('tree:loaded', { tree, timestamp: new Date() });

      this.updateConnectedUsersCount();
    } catch (error) {
      this.logger.error("Erreur lors de l'envoi des données initiales:", error);
    }
  }

  private broadcastCategoryEvent(
    event: string,
    payload: CategoryEventPayload,
    excludeClient?: AuthenticatedSocket,
  ) {
    const data = {
      ...payload,
      timestamp: new Date(),
    };

    //  Diffuser à tous les clients publics
    if (excludeClient) {
      this.server
        .to('categories:public')
        .except(excludeClient.id)
        .emit(event, data);
    } else {
      this.server.to('categories:public').emit(event, data);
    }

    //  Mettre à jour l'arbre pour tous si nécessaire
    if (
      [
        'category:created',
        'category:updated',
        'category:deleted',
        'categories:reordered',
      ].includes(event)
    ) {
      void this.refreshTreeForAll();
    }
  }

  private async refreshTreeForAll() {
    try {
      //  Rafraîchir l'arbre actif pour les clients
      const activeTree = await this.categoriesService.getTree();
      this.server.to('categories:public').emit('tree:updated', {
        tree: activeTree,
        timestamp: new Date(),
      });

      //  Rafraîchir l'arbre complet pour les admins/managers
      const fullTree = await this.categoriesService.getFullTree();
      this.server.to('categories:admin').emit('admin:tree:updated', {
        tree: fullTree,
        timestamp: new Date(),
      });
    } catch (error) {
      this.logger.error(
        "Erreur lors du rafraîchissement de l'arborescence:",
        error,
      );
    }
  }

  private updateConnectedUsersCount() {
    const publicCount = this.connectedUsers.get('categories:public')?.size || 0;
    const adminCount = this.connectedUsers.get('categories:admin')?.size || 0;

    this.server.to('categories:public').emit('users:connected', {
      publicCount,
      adminCount,
      timestamp: new Date(),
    });
  }

  // ==================== MÉTHODES PUBLIQUES ====================

  /**
   *  Notifier tous les clients d'un changement de catégorie
   * Appelé depuis d'autres services (ex: après un changement via API REST)
   */
  notifyCategoryChange(event: string, data: CategoryEventPayload) {
    this.broadcastCategoryEvent(event, data);
  }

  /**
   *  Notifier les administrateurs d'un événement spécifique
   */
  notifyAdmins(event: string, data: CategoryEventPayload) {
    this.server.to('categories:admin').emit(`admin:${event}`, {
      ...data,
      timestamp: new Date(),
    });
  }

  /**
   *  Notifier les utilisateurs abonnés à une catégorie spécifique
   */
  notifyCategorySubscribers(
    categoryId: string,
    event: string,
    data: CategoryEventPayload,
  ) {
    this.server.to(`category:${categoryId}`).emit(event, {
      ...data,
      categoryId,
      timestamp: new Date(),
    });
  }

  /**
   *  Émettre un événement de création de catégorie
   */
  emitCategoryCreated(category: Category, userId: string): void {
    if (!this.server) return;
    this.broadcastCategoryEvent('category:created', { category });
    this.server.to('categories:admin').emit('admin:category:created', {
      category,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: category:created par ${userId}`);
  }

  /**
   *  Émettre un événement de mise à jour de catégorie
   */
  emitCategoryUpdated(category: Category, userId: string): void {
    if (!this.server) return;
    this.broadcastCategoryEvent('category:updated', { category });
    this.server.to('categories:admin').emit('admin:category:updated', {
      category,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: category:updated par ${userId}`);
  }

  /**
   *  Émettre un événement de suppression de catégorie
   */
  emitCategoryDeleted(categoryId: string, userId: string): void {
    if (!this.server) return;
    this.broadcastCategoryEvent('category:deleted', { id: categoryId });
    this.server.to('categories:admin').emit('admin:category:deleted', {
      categoryId,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(
      `WebSocket émis: category:deleted ${categoryId} par ${userId}`,
    );
  }

  /**
   *  Émettre un événement de réorganisation de l'arbre
   */
  emitTreeReordered(tree: unknown[], userId: string): void {
    if (!this.server) return;
    this.server.to('categories:public').emit('tree:updated', {
      tree,
      timestamp: new Date(),
    });
    this.server.to('categories:admin').emit('admin:tree:reordered', {
      tree,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: tree:reordered par ${userId}`);
  }

  /**
   *  Émettre un événement de mutation de l'arbre complète
   */
  emitTreeMutated(tree: unknown[], mutation: string, userId: string): void {
    this.server.to('categories:public').emit('tree:mutated', {
      tree,
      mutation,
      timestamp: new Date(),
    });
    this.server.to('categories:admin').emit('admin:tree:mutated', {
      tree,
      mutation,
      userId,
      timestamp: new Date(),
    });
    this.logger.log(`WebSocket émis: tree:mutated - ${mutation} par ${userId}`);
  }

  /**
   *  Obtenir les statistiques de connexion
   */
  getConnectionStats() {
    return {
      totalConnections: this.userSockets.size,
      publicUsers: this.connectedUsers.get('categories:public')?.size || 0,
      adminUsers: this.connectedUsers.get('categories:admin')?.size || 0,
      rooms: Array.from(this.connectedUsers.keys()),
    };
  }

  /**
   *  Forcer le rafraîchissement de l'arbre pour tous les clients
   */
  async forceRefreshTree(): Promise<void> {
    await this.refreshTreeForAll();
  }
}
