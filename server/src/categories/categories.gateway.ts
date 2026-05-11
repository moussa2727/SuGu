// categories.gateway.ts
// ============================================================================
// CATEGORIES GATEWAY — étend BaseGateway
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';
import { UserRole } from '@prisma/client';
import {
  AppEventsService,
  CategoriesRealtimeEvent,
} from '@/common/events/app-events.service';
import * as baseGateway from '@/common/events/base.gateway';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';

// Définir un type de retour simple pour éviter les problèmes d'export
interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  photoUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  parent?: CategoryResponse | null;
  children?: CategoryResponse[];
  managerCount?: number;
  productCount?: number;
}

@WebSocketGateway({
  namespace: '/categories',
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtGuard)
export class CategoriesGateway extends baseGateway.BaseGateway {
  constructor(
    private readonly categoriesService: CategoriesService,
    appEvents: AppEventsService,
  ) {
    super(
      {
        namespace: '/categories',
        verboseLogging: process.env.NODE_ENV === 'development',
        allowUnauthenticated: true,
      },
      appEvents,
    );
  }

  // ── AppEvents handler ──────────────────────────────────────────────────────

  protected override onCategoryEvent(evt: CategoriesRealtimeEvent): void {
    switch (evt.type) {
      case 'category:created':
        this.broadcastToPublic('category:created', { category: evt.category });
        this.emitToAdmins('admin:category:created', {
          category: evt.category,
          triggeredBy: evt.triggeredBy,
          timestamp: new Date().toISOString(),
        });
        this.refreshTreeForAll();
        break;

      case 'category:updated':
        this.broadcastToPublic('category:updated', { category: evt.category });
        this.emitToAdmins('admin:category:updated', {
          category: evt.category,
          triggeredBy: evt.triggeredBy,
          timestamp: new Date().toISOString(),
        });
        this.refreshTreeForAll();
        break;

      case 'category:deleted':
        this.broadcastToPublic('category:deleted', {
          categoryId: evt.categoryId,
        });
        this.emitToAdmins('admin:category:deleted', {
          categoryId: evt.categoryId,
          triggeredBy: evt.triggeredBy,
          timestamp: new Date().toISOString(),
        });
        this.refreshTreeForAll();
        break;

      case 'tree:reordered':
        this.broadcastToPublic('tree:updated', { tree: evt.tree });
        this.emitToAdmins('admin:tree:reordered', {
          tree: evt.tree,
          triggeredBy: evt.triggeredBy,
          timestamp: new Date().toISOString(),
        });
        break;

      default: {
        const _exhaustiveCheck: never = evt;
        this.logger.warn(
          `Unhandled category event type: ${(_exhaustiveCheck as any).type}`,
        );
      }
    }
  }

  // ── Room assignment override ───────────────────────────────────────────────

  protected override async joinUserRooms(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'],
  ): Promise<void> {
    await super.joinUserRooms(socket, user);

    if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
      await socket.join('categories:admin');
      if (this.config.verboseLogging) {
        this.logger.debug(
          `User ${this.maskId(user.id)} joined categories:admin room`,
        );
      }
    }
  }

  // ── sendInitialData ────────────────────────────────────────────────────────

  protected override async sendInitialData(
    socket: baseGateway.AuthenticatedSocket,
    user: baseGateway.AuthenticatedSocket['user'] | null,
  ): Promise<void> {
    socket.emit('connected', {
      namespace: this.config.namespace,
      userId: user?.id,
      role: user?.role,
      timestamp: new Date().toISOString(),
    });

    try {
      const isPrivileged =
        user &&
        (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER);

      const [categories, tree] = await Promise.all([
        isPrivileged
          ? this.categoriesService.findAllForManager()
          : this.categoriesService.findAll(),
        isPrivileged
          ? this.categoriesService.getFullTree()
          : this.categoriesService.getTree(),
      ]);

      socket.emit('categories:loaded', {
        categories,
        timestamp: new Date().toISOString(),
      });

      socket.emit('tree:loaded', {
        tree,
        timestamp: new Date().toISOString(),
      });

      if (this.config.verboseLogging) {
        this.logger.debug(
          `Initial categories data sent to ${user ? this.maskId(user.id) : 'anonymous'}`,
        );
      }
    } catch (error) {
      this.logger.error("Erreur lors de l'envoi des données initiales:", error);
      this.emitError(
        socket,
        'Erreur lors du chargement des catégories',
        'CATEGORIES_LOAD_ERROR',
      );
    }
  }

  // ── Message handlers ───────────────────────────────────────────────────────

  @SubscribeMessage('getCategories')
  async handleGetCategories(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<CategoryResponse[]> {
    const user = this.getUserFromSocket(client);
    const isPrivileged =
      user && (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER);

    const categories = isPrivileged
      ? await this.categoriesService.findAllForManager()
      : await this.categoriesService.findAll();

    client.emit('categories:loaded', {
      categories,
      timestamp: new Date().toISOString(),
    });

    return categories as CategoryResponse[];
  }

  @SubscribeMessage('getTree')
  async handleGetTree(
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<CategoryResponse[]> {
    const user = this.getUserFromSocket(client);
    const isPrivileged =
      user && (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER);

    const tree = isPrivileged
      ? await this.categoriesService.getFullTree()
      : await this.categoriesService.getTree();

    client.emit('tree:loaded', {
      tree,
      timestamp: new Date().toISOString(),
    });

    return tree as CategoryResponse[];
  }

  @SubscribeMessage('createCategory')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleCreateCategory(
    @MessageBody() createDto: CreateCategoryDto,
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{
    success: boolean;
    category?: CategoryResponse;
    error?: string;
  }> {
    try {
      const user = this.getRequiredUser(client);
      const category = await this.categoriesService.create(createDto);

      if (this.config.verboseLogging) {
        this.logger.log(
          `Category created by ${this.maskId(user.id)}: ${category.name}`,
        );
      }

      return { success: true, category: category as CategoryResponse };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'CATEGORY_CREATE_FAILED');
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('updateCategory')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleUpdateCategory(
    @MessageBody() data: { id: string; updateDto: UpdateCategoryDto },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{
    success: boolean;
    category?: CategoryResponse;
    error?: string;
  }> {
    try {
      const user = this.getRequiredUser(client);
      const category = await this.categoriesService.update(
        data.id,
        data.updateDto,
      );

      if (this.config.verboseLogging) {
        this.logger.log(
          `Category updated by ${this.maskId(user.id)}: ${data.id}`,
        );
      }

      return { success: true, category: category as CategoryResponse };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'CATEGORY_UPDATE_FAILED');
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('deleteCategory')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleDeleteCategory(
    @MessageBody() data: { id: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      await this.categoriesService.remove(data.id);

      if (this.config.verboseLogging) {
        this.logger.log(
          `Category deleted by ${this.maskId(user.id)}: ${data.id}`,
        );
      }

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'CATEGORY_DELETE_FAILED');
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('reorderCategories')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleReorderCategories(
    @MessageBody() data: { orders: { id: string; sortOrder: number }[] },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const user = this.getRequiredUser(client);
      await this.categoriesService.reorder(data.orders);

      if (this.config.verboseLogging) {
        this.logger.log(`Categories reordered by ${this.maskId(user.id)}`);
      }

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.emitError(client, errorMessage, 'CATEGORY_REORDER_FAILED');
      return { success: false, error: errorMessage };
    }
  }

  @SubscribeMessage('subscribeToCategory')
  async handleSubscribeToCategory(
    @MessageBody() data: { categoryId: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; message?: string }> {
    await client.join(`category:${data.categoryId}`);
    client.emit('subscribed:category', {
      categoryId: data.categoryId,
      timestamp: new Date().toISOString(),
    });

    if (this.config.verboseLogging) {
      const user = this.getUserFromSocket(client);
      this.logger.debug(
        `Subscribed to category ${data.categoryId}: ${user ? this.maskId(user.id) : 'anonymous'}`,
      );
    }

    return {
      success: true,
      message: `Subscribed to category ${data.categoryId}`,
    };
  }

  @SubscribeMessage('unsubscribeFromCategory')
  async handleUnsubscribeFromCategory(
    @MessageBody() data: { categoryId: string },
    @ConnectedSocket() client: baseGateway.AuthenticatedSocket,
  ): Promise<{ success: boolean; message?: string }> {
    await client.leave(`category:${data.categoryId}`);
    client.emit('unsubscribed:category', {
      categoryId: data.categoryId,
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Unsubscribed from category ${data.categoryId}`,
    };
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: baseGateway.AuthenticatedSocket): void {
    client.emit('pong', {
      timestamp: new Date().toISOString(),
      namespace: this.config.namespace,
    });
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  /** Émet vers la room publique (tous les utilisateurs connectés) */
  private broadcastToPublic(event: string, data: Record<string, any>): void {
    if (!this.server) return;

    this.server.to('public').emit(event, {
      ...data,
      _meta: {
        timestamp: new Date().toISOString(),
        broadcast: true,
      },
    });
  }

  /** Rafraîchit l'arbre pour les clients publics et les admins/managers */
  private async refreshTreeForAll(): Promise<void> {
    if (!this.server) return;

    try {
      const [activeTree, fullTree] = await Promise.all([
        this.categoriesService.getTree(),
        this.categoriesService.getFullTree(),
      ]);

      this.server.to('public').emit('tree:updated', {
        tree: activeTree,
        _meta: { timestamp: new Date().toISOString() },
      });

      this.server.to('categories:admin').emit('admin:tree:updated', {
        tree: fullTree,
        _meta: { timestamp: new Date().toISOString() },
      });

      if (this.config.verboseLogging) {
        this.logger.debug('Tree refreshed for all clients');
      }
    } catch (error) {
      this.logger.error('Erreur refreshTreeForAll:', error);
    }
  }
}
