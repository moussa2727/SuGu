import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { RealTimeSalesService } from '../common/events/real-time-sales.service';

// WebSocket payload types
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
})
export class ProductsGateway implements OnGatewayInit {
  constructor(
    private readonly productsService: ProductsService,
    private readonly realTimeSalesService: RealTimeSalesService,
  ) {}

  afterInit(server: Server) {
    this.realTimeSalesService.setServer(server);
  }

  @SubscribeMessage('createProduct')
  async create(@MessageBody() payload: CreateProductPayload) {
    return this.productsService.create(
      payload.dto,
      payload.userId,
      payload.userRole,
    );
  }

  @SubscribeMessage('findAllProducts')
  async findAll(@MessageBody() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  @SubscribeMessage('findOneProduct')
  async findOne(@MessageBody() payload: FindByIdPayload) {
    return this.productsService.findById(
      payload.id,
      payload.includeInactive ?? false,
    );
  }

  @SubscribeMessage('updateProduct')
  async update(@MessageBody() payload: UpdateProductPayload) {
    return this.productsService.update(
      payload.id,
      payload.dto,
      payload.userId,
      payload.userRole,
    );
  }

  @SubscribeMessage('removeProduct')
  async remove(@MessageBody() payload: RemoveProductPayload) {
    await this.productsService.remove(
      payload.id,
      payload.userId,
      payload.userRole,
    );
    return { success: true, message: 'Produit supprimé' };
  }
}
