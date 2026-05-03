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
import { ProductsService } from '@/products/products.service';
import { CreateProductDto } from '@/products/dto/create-product.dto';
import { UpdateProductDto } from '@/products/dto/update-product.dto';
import { ProductQueryDto } from '@/products/dto/product-query.dto';
import { ProductResponseDto } from '@/products/dto/product-response.dto';
import { RealTimeSalesService } from '@/common/events/real-time-sales.service';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Subscription } from 'rxjs';
import { AppEventsService } from '@/common/events/app-events.service';

interface CreateProductPayload {
  dto: CreateProductDto;
  userId: string;
  userRole: string;
}

interface UpdateProductPayload {
  id: string;
  dto: UpdateProductDto;
  userId: string;
  userRole: string;
}

interface RemoveProductPayload {
  id: string;
  userId: string;
  userRole: string;
}

interface FindByIdPayload {
  id: string;
  includeInactive?: boolean;
}

@WebSocketGateway({
  namespace: '/products',
  cors: { origin: process.env.FRONTEND_URL },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class ProductsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(ProductsGateway.name);
  private realtimeSub?: Subscription;

  @WebSocketServer() server!: Server;

  constructor(
    private readonly productsService: ProductsService,
    private readonly realTimeSalesService: RealTimeSalesService,
    private readonly appEvents: AppEventsService,
  ) {}

  afterInit(server: Server) {
    this.realTimeSalesService.setServer(server);
    this.logger.log('WebSocket Gateway initialisé');  

    // Brancher les événements métier (service) -> websocket (gateway)
    this.realtimeSub?.unsubscribe();
    this.realtimeSub = this.appEvents.products$.subscribe((evt) => {
      // Le server est défini après afterInit; ici on est safe.
      switch (evt.type) {
        case 'product:created':
          this.emitProductCreated(evt.product as ProductResponseDto, evt.managerUserId);
          break;
        case 'product:updated':
          this.emitProductUpdated(evt.product as ProductResponseDto, evt.managerUserId);
          break;
        case 'product:deleted':
          this.emitProductDeleted(evt.productId, evt.managerUserId);
          break;
        case 'product:status_changed':
          this.emitProductStatusChanged(
            evt.product as ProductResponseDto,
              evt.managerUserId,
            evt.newStatus,
          );
          break;
        case 'product:price_changed':
          this.emitProductPriceChanged(
            evt.productId,
            evt.oldPrice,
            evt.newPrice,
          );
          break;
        case 'product:stock_alert':
          this.emitProductStockAlert(
            evt.productId,
            evt.currentStock,
            evt.threshold,
            evt.managerUserId,
          );
          break;
        case 'products:bulk_deactivated':
          this.emitBulkDeactivated(evt.managerUserId, evt.productCount);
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

  private getUserFromSocket(client: Socket): {
    id: string;
    email: string;
    role: UserRole;
  } {
    const user = (
      client as unknown as {
        user: { id: string; email: string; role: UserRole };
      }
    ).user;
    if (!user) {
      throw new UnauthorizedException('Utilisateur non authentifié');
    }
    return user;
  }

  // ==================== MESSAGE HANDLERS ====================

  @SubscribeMessage('createProduct')
  @Roles(UserRole.MANAGER) //MANAGER ONLY
  async create(
    @MessageBody() payload: CreateProductPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    return this.productsService.create(payload.dto, user.id, user.role);
  }

  @SubscribeMessage('updateProduct')
  @Roles(UserRole.MANAGER) // MANAGER ONLY
  async update(
    @MessageBody() payload: UpdateProductPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    return this.productsService.update(
      payload.id,
      payload.dto,
      user.id,
      user.role,
    );
  }

  @SubscribeMessage('removeProduct')
  @Roles(UserRole.MANAGER) // MANAGER ONLY
  async remove(
    @MessageBody() payload: RemoveProductPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    await this.productsService.remove(payload.id, user.id, user.role);
    return { success: true, message: 'Produit supprimé' };
  }

  @SubscribeMessage('findAllProducts')
  async findAll(@MessageBody() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  @SubscribeMessage('findOneProduct')
  async findOne(@MessageBody() payload: FindByIdPayload) {
    return this.productsService.findById(payload.id);
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('pong');
  }

  // ==================== ÉMISSIONS ====================

  /**
   * ÉMISSION product:created
   * - Émis sur la room du manager concerné (ses propres produits)
   * - Émis sur la room role:CLIENT pour les nouveaux produits disponibles
   */
  emitProductCreated(product: ProductResponseDto, managerUserId: string): void {
    if (!this.server) return;
    // Room manager
    this.server.to(`manager:${managerUserId}`).emit('product:created', {
      product,
      managerUserId,
      timestamp: new Date(),
    });

    // Room clients (nouveaux produits disponibles)
    this.server.to('role:CLIENT').emit('product:created', {
      product,
      timestamp: new Date(),
    });

    this.logger.log(
      `WebSocket émis: product:created pour manager ${managerUserId}`,
    );
  }

  /**
   * ÉMISSION product:updated
   * - Émis sur la room du manager concerné
   * - Émis sur admins pour suivi système
   */
  emitProductUpdated(product: ProductResponseDto, managerUserId: string): void {
    if (!this.server) return;
    this.server.to(`manager:${managerUserId}`).emit('product:updated', {
      product,
      managerUserId,
      timestamp: new Date(),
    });

    this.server.to('admins').emit('product:updated', {
      product,
      managerUserId,
      timestamp: new Date(),
    });

    this.logger.log(
      `WebSocket émis: product:updated pour manager ${managerUserId}`,
    );
  }

  /**
   * ÉMISSION product:deleted
   * - Émis sur la room du manager concerné
   */
  emitProductDeleted(productId: string, managerUserId: string): void {
    if (!this.server) return;
    this.server.to(`manager:${managerUserId}`).emit('product:deleted', {
      productId,
      managerUserId,
      timestamp: new Date(),
    });

    this.logger.log(
      `WebSocket émis: product:deleted pour manager ${managerUserId}`,
    );
  }

  /**
   * ÉMISSION product:deactivated
   * - Émis sur la room du manager concerné
   * - Émis sur role:CLIENT pour indisponibilité
   * - Émis sur admins
   */
  emitProductStatusChanged(
    product: ProductResponseDto,
    managerUserId: string,
    newStatus: boolean,
  ): void {
    if (!this.server) return;
    const eventName = newStatus ? 'product:activated' : 'product:deactivated';

    this.server.to(`manager:${managerUserId}`).emit(eventName, {
      product,
      managerUserId,
      newStatus,
      timestamp: new Date(),
    });

    this.server.to('role:CLIENT').emit(eventName, {
      productId: product.id,
      newStatus,
      timestamp: new Date(),
    });

    this.server.to('admins').emit(eventName, {
      product,
      managerUserId,
      newStatus,
      timestamp: new Date(),
    });

    this.logger.log(
      `WebSocket émis: ${eventName} pour manager ${managerUserId}`,
    );
  }

  /**
   * ÉMISSION product:price_changed
   * - Émis sur role:CLIENT pour alerte panier
   */
  emitProductPriceChanged(
    productId: string,
    oldPrice: number,
    newPrice: number,
  ): void {
    if (!this.server) return;
    this.server.to('role:CLIENT').emit('product:price_changed', {
      productId,
      oldPrice,
      newPrice,
      timestamp: new Date(),
    });

    this.logger.log(
      `WebSocket émis: product:price_changed pour produit ${productId}`,
    );
  }

  /**
   * ÉMISSION product:stock_alert
   * - Émis sur la room du manager concerné
   * - Émis sur admins
   */
  emitProductStockAlert(
    productId: string,
    currentStock: number,
    threshold: number,
    managerUserId: string,
  ): void {
    if (!this.server) return;
    this.server.to(`manager:${managerUserId}`).emit('product:stock_alert', {
      productId,
      currentStock,
      threshold,
      timestamp: new Date(),
    });

    this.server.to('admins').emit('product:stock_alert', {
      productId,
      currentStock,
      threshold,
      managerUserId,
      timestamp: new Date(),
    });

    this.logger.log(
      `WebSocket émis: product:stock_alert pour produit ${productId}`,
    );
  }

  /**
   * ÉMISSION products:bulk_deactivated
   * - Désactivation en cascade depuis company
   */
  emitBulkDeactivated(managerUserId: string, productCount: number): void {
    if (!this.server) return;
    this.server
      .to(`manager:${managerUserId}`)
      .emit('products:bulk_deactivated', {
        managerUserId,
        productCount,
        timestamp: new Date(),
      });

    this.server.to('role:CLIENT').emit('products:bulk_deactivated', {
      managerUserId,
      productCount,
      timestamp: new Date(),
    });

    this.logger.log(
      `WebSocket émis: products:bulk_deactivated pour manager ${managerUserId}`,
    );
  }
}
