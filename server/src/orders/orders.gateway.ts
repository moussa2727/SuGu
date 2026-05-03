import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import {
  UseGuards,
  Logger,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Socket, Server } from 'socket.io';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrderItemResponseDto } from './dto/order-response.dto';
import { WsJwtGuard } from '../common/guards/ws-jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ProductsService } from '../products/products.service';
import { RealTimeSalesService } from '../common/events/real-time-sales.service';

// WebSocket payload types
interface UpdateOrderPayload {
  id: string;
  dto: UpdateOrderDto;
}

interface UpdateStatusPayload {
  id: string;
  dto: UpdateOrderStatusDto;
  changedBy?: string;
}

interface UpdatePaymentPayload {
  id: string;
  dto: UpdatePaymentStatusDto;
}

interface CompanySalesFilter {
  managerProfileId?: string;
  companySlug?: string;
}

interface RealTimeSaleEvent {
  type: 'NEW_ORDER' | 'ORDER_STATUS_UPDATE' | 'PAYMENT_CONFIRMED';
  orderId: string;
  orderNumber: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    managerProfileId: string;
    companyName: string;
    companySlug: string;
  }>;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: Date;
}

@WebSocketGateway({
  namespace: '/orders',
  cors: { origin: process.env.FRONTEND_URL },
})
@UseGuards(WsJwtGuard, RolesGuard)
export class OrdersGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(OrdersGateway.name);

  constructor(
    private readonly ordersService: OrdersService,
    private readonly productsService: ProductsService,
    private readonly realTimeSalesService: RealTimeSalesService,
  ) {}

  // Override pour initialiser le serveur dans le service
  afterInit(server: Server) {
    this.realTimeSalesService.setServer(server);
  }

  // Gestion des connexions WebSocket
  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  // Handler pour le health check WebSocket
  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket): void {
    client.emit('pong');
  }

  // Helper pour extraire l'utilisateur du socket
  private getUserFromSocket(client: Socket) {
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

  // Helper pour vérifier les droits d'accès manager
  private async getManagerProfile(userId: string) {
    const managerProfile =
      await this.productsService.getManagerProfileByUserId(userId);
    if (!managerProfile) {
      throw new ForbiddenException('Accès réservé aux managers');
    }
    return managerProfile;
  }

  // Helper pour filtrer les items par entreprise
  private filterItemsByCompany(
    items: OrderItemResponseDto[],
    managerProfileId?: string,
  ): OrderItemResponseDto[] {
    if (!managerProfileId) return items;

    return items.filter((item) => item.managerProfileId === managerProfileId);
  }

  // Helper pour filtrer les items de vente par entreprise
  private filterSaleItemsByCompany(
    items: RealTimeSaleEvent['items'],
    managerProfileId?: string,
  ): RealTimeSaleEvent['items'] {
    if (!managerProfileId) return items;

    return items.filter((item) => item.managerProfileId === managerProfileId);
  }

  // Helper pour émettre les événements de tracking temps réel
  private emitRealTimeSaleEvent(event: RealTimeSaleEvent) {
    this.realTimeSalesService.emitRealTimeSaleEvent(event);
  }

  @SubscribeMessage('createOrder')
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  async create(
    @MessageBody() createDto: CreateOrderDto,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    // Assigner le clientId de l'utilisateur authentifié
    const dto = { ...createDto, clientId: createDto.clientId || user.id };
    const order = await this.ordersService.create(dto);

    // Émettre l'événement de tracking temps réel
    const saleEvent: RealTimeSaleEvent = {
      type: 'NEW_ORDER',
      orderId: order.id,
      orderNumber: order.orderNumber,
      items: order.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
        managerProfileId: item.managerProfileId!,
        companyName: item.companyName!,
        companySlug: item.companySlug!,
      })),
      totalAmount: order.totalAmount,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
    };

    this.emitRealTimeSaleEvent(saleEvent);
    return order;
  }

  @SubscribeMessage('findAllOrders')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async findAll(
    @MessageBody() query: OrderQueryDto & CompanySalesFilter,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    this.logger.log(`User ${user.id} fetching all orders`);

    // Si c'est un manager, filtrer par son entreprise
    if (user.role === UserRole.MANAGER) {
      const managerProfile = await this.getManagerProfile(user.id);
      query.managerProfileId = managerProfile.id;
    }

    const orders = await this.ordersService.findAll(query);

    // Filtrer les items par entreprise si nécessaire
    if (query.managerProfileId) {
      orders.data = orders.data.map((order) => ({
        ...order,
        items: this.filterItemsByCompany(order.items, query.managerProfileId),
      }));
    }

    return orders;
  }

  @SubscribeMessage('findOneOrder')
  async findOne(@MessageBody() id: string) {
    // Vérifier que l'utilisateur a le droit de voir cette commande
    return this.ordersService.findOne(id);
  }

  @SubscribeMessage('updateOrder')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async update(
    @MessageBody() payload: UpdateOrderPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    this.logger.log(`Rôle attentent cette réquête: ${user.role}`);
    return this.ordersService.update(payload.id, payload.dto);
  }

  @SubscribeMessage('updateOrderStatus')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async updateStatus(
    @MessageBody() payload: UpdateStatusPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    return this.ordersService.updateStatus(
      payload.id,
      payload.dto,
      user.id, // Utiliser l'ID de l'utilisateur authentifié
    );
  }

  @SubscribeMessage('updatePaymentStatus')
  @Roles(UserRole.ADMIN)
  async updatePaymentStatus(
    @MessageBody() payload: UpdatePaymentPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    this.logger.log(
      `Admin ${user.id} updating payment status for order ${payload.id}`,
    );
    return this.ordersService.updatePaymentStatus(payload.id, payload.dto);
  }

  @SubscribeMessage('removeOrder')
  @Roles(UserRole.ADMIN)
  async remove(@MessageBody() id: string, @ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    this.logger.log(`Admin ${user.id} removing order ${id}`);
    await this.ordersService.remove(id);
    return { success: true, message: 'Commande supprimée' };
  }

  // Nouvelles méthodes pour le tracking temps réel par entreprise

  @SubscribeMessage('joinCompanyRoom')
  @Roles(UserRole.MANAGER)
  async joinCompanyRoom(@ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    const managerProfile = await this.getManagerProfile(user.id);
    const roomName = `company:${managerProfile.id}`;

    void client.join(roomName);
    this.logger.log(`Manager ${user.id} joined room: ${roomName}`);

    return {
      success: true,
      message: `Connecté au suivi des ventes pour ${managerProfile.companyName}`,
      roomName,
      companyName: managerProfile.companyName,
    };
  }

  @SubscribeMessage('leaveCompanyRoom')
  @Roles(UserRole.MANAGER)
  async leaveCompanyRoom(@ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);
    const managerProfile = await this.getManagerProfile(user.id);
    const roomName = `company:${managerProfile.id}`;

    void client.leave(roomName);
    this.logger.log(`Manager ${user.id} left room: ${roomName}`);

    return {
      success: true,
      message: `Déconnecté du suivi des ventes pour ${managerProfile.companyName}`,
    };
  }

  @SubscribeMessage('joinAdminRoom')
  @Roles(UserRole.ADMIN)
  joinAdminRoom(@ConnectedSocket() client: Socket) {
    const user = this.getUserFromSocket(client);

    void client.join('admins');
    this.logger.log(`Admin ${user.id} joined admin room`);

    return {
      success: true,
      message: 'Connecté au suivi global des ventes',
    };
  }

  @SubscribeMessage('getCompanySales')
  @Roles(UserRole.MANAGER)
  async getCompanySales(
    @MessageBody() filter: CompanySalesFilter,
    @ConnectedSocket() client: Socket,
  ) {
    const user = this.getUserFromSocket(client);
    const managerProfile = await this.getManagerProfile(user.id);

    // Forcer le filtrage par entreprise du manager connecté
    filter.managerProfileId = managerProfile.id;

    const orders = await this.ordersService.findAll({
      page: 1,
      limit: 50,
      ...filter,
    });

    // Filtrer les items pour ne montrer que ceux de l'entreprise
    const filteredOrders = orders.data.map((order) => ({
      ...order,
      items: this.filterItemsByCompany(order.items, filter.managerProfileId),
    }));

    // Calculer les statistiques
    const totalSales = filteredOrders.reduce(
      (sum, order) => sum + order.totalAmount,
      0,
    );
    const totalItems = filteredOrders.reduce(
      (sum, order) =>
        sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0,
    );

    return {
      orders: filteredOrders,
      stats: {
        totalSales,
        totalOrders: filteredOrders.length,
        totalItems,
        companyName: managerProfile.companyName,
      },
      meta: orders.meta,
    };
  }
}
