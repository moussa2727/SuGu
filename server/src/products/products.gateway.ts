// ============================================================================
// PRODUCTS GATEWAY — étend BaseGateway
// ============================================================================

import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { ProductFilterParams } from './repositories/products.repository';
import { WsJwtGuard } from '@/common/guards/ws-jwt.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import {
  AppEventsService,
  ProductsRealtimeEvent,
} from '@/common/events/app-events.service';
import { BaseGateway } from '@/common/events/base.gateway';
import type { AuthenticatedSocket } from '@/common/events/base.gateway';

interface CreateProductPayload {
  dto: CreateProductDto;
}
interface UpdateProductPayload {
  id: string;
  dto: UpdateProductDto;
}
interface FindByIdPayload {
  id: string;
}

@WebSocketGateway({
  namespace: '/products',
  cors: { origin: process.env['FRONTEND_URL'] },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class ProductsGateway extends BaseGateway {
  constructor(
    private readonly productsService: ProductsService,
    appEvents: AppEventsService,
  ) {
    super({ namespace: '/products', verboseLogging: false }, appEvents);
  }

  // ── AppEvents handler ──────────────────────────────────────────────────────

  protected override onProductEvent(evt: ProductsRealtimeEvent): void {
    switch (evt.type) {
      case 'product:created':
        this.emitProductCreated(
          evt.product as unknown as ProductResponseDto,
          evt.triggeredBy,
        );
        break;
      case 'product:updated':
        this.emitProductUpdated(
          evt.product as unknown as ProductResponseDto,
          evt.triggeredBy,
        );
        break;
      case 'product:deleted':
        this.emitProductDeleted(evt.productId, evt.triggeredBy);
        break;
      case 'product:status_changed':
        this.emitProductStatusChanged(
          evt.product as unknown as ProductResponseDto,
          evt.triggeredBy,
          evt.newStatus,
        );
        break;
      case 'product:price_changed':
        this.emitProductPriceChanged(evt.productId, evt.oldPrice, evt.newPrice);
        break;
      case 'product:stock_alert':
        this.emitProductStockAlert(
          evt.productId,
          evt.currentStock,
          evt.threshold,
          evt.triggeredBy,
        );
        break;
      case 'products:bulk_deactivated':
        this.emitBulkDeactivated(evt.triggeredBy, evt.productCount);
        break;
    }
  }

  // ── Message handlers ───────────────────────────────────────────────────────

  @SubscribeMessage('createProduct')
  @Roles(UserRole.MANAGER)
  async create(
    @MessageBody() payload: CreateProductPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.productsService.create(payload.dto, user.id, user.role);
  }

  @SubscribeMessage('updateProduct')
  @Roles(UserRole.MANAGER)
  async update(
    @MessageBody() payload: UpdateProductPayload,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    return this.productsService.update(
      payload.id,
      payload.dto,
      user.id,
      user.role,
    );
  }

  @SubscribeMessage('removeProduct')
  @Roles(UserRole.MANAGER)
  async remove(
    @MessageBody() payload: { id: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getRequiredUser(client);
    await this.productsService.remove(payload.id, user.id, user.role);
    return { success: true, message: 'Produit supprimé' };
  }

  @SubscribeMessage('findAllProducts')
  async findAll(@MessageBody() query: ProductQueryDto) {
    const params: ProductFilterParams = {
      page: query.page,
      limit: query.limit,
      search: query.search,
      categoryId: query.categoryId,
      managerId: query.managerId,
      isActive: query.isActive,
      lowStock: query.lowStock,
      sortBy: query.sortBy,
      order: query.order,
    };
    return this.productsService.findAll(params);
  }

  @SubscribeMessage('findOneProduct')
  async findOne(@MessageBody() payload: FindByIdPayload) {
    return this.productsService.findById(payload.id);
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket): void {
    client.emit('pong');
  }

  // ── Emit helpers ───────────────────────────────────────────────────────────

  protected emitProductCreated(
    product: ProductResponseDto,
    managerProfileId: string,
  ): void {
    this.emitToManager(managerProfileId, 'product:created', {
      product,
      managerProfileId,
    });
    this.emitToRole(UserRole.CLIENT, 'product:created', { product });
  }

  protected emitProductUpdated(
    product: ProductResponseDto,
    managerProfileId: string,
  ): void {
    this.emitToManager(managerProfileId, 'product:updated', {
      product,
      managerProfileId,
    });
    this.emitToAdmins('product:updated', { product, managerProfileId });
  }

  private emitProductDeleted(
    productId: string,
    managerProfileId: string,
  ): void {
    this.emitToManager(managerProfileId, 'product:deleted', {
      productId,
      managerProfileId,
    });
  }

  private emitProductStatusChanged(
    product: ProductResponseDto,
    managerProfileId: string,
    newStatus: boolean,
  ): void {
    const eventName = newStatus ? 'product:activated' : 'product:deactivated';
    this.emitToManager(managerProfileId, eventName, {
      product,
      managerProfileId,
      newStatus,
    });
    this.emitToRole(UserRole.CLIENT, eventName, {
      productId: product.id,
      newStatus,
    });
    this.emitToAdmins(eventName, { product, managerProfileId, newStatus });
  }

  private emitProductPriceChanged(
    productId: string,
    oldPrice: number,
    newPrice: number,
  ): void {
    this.emitToRole(UserRole.CLIENT, 'product:price_changed', {
      productId,
      oldPrice,
      newPrice,
    });
  }

  private emitProductStockAlert(
    productId: string,
    currentStock: number,
    threshold: number,
    managerProfileId: string,
  ): void {
    this.emitToManager(managerProfileId, 'product:stock_alert', {
      productId,
      currentStock,
      threshold,
    });
    this.emitToAdmins('product:stock_alert', {
      productId,
      currentStock,
      threshold,
      managerProfileId,
    });
  }

  private emitBulkDeactivated(
    managerProfileId: string,
    productCount: number,
  ): void {
    this.emitToManager(managerProfileId, 'products:bulk_deactivated', {
      managerProfileId,
      productCount,
    });
    this.emitToRole(UserRole.CLIENT, 'products:bulk_deactivated', {
      managerProfileId,
      productCount,
    });
  }
}
