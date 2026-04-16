import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import {
  OrderResponseDto,
  OrderListResponseDto,
} from './dto/order-response.dto';
import type { CurrentUser } from '../interfaces/current-user.interface';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Créer une nouvelle commande' })
  @ApiResponse({ status: 201, type: OrderResponseDto })
  async create(
    @Body() createDto: CreateOrderDto,
    @Request() req: { user: CurrentUser },
  ): Promise<OrderResponseDto> {
    // Vérifier que le client crée pour lui-même (sauf admin)
    if (
      req.user.role !== UserRole.ADMIN &&
      createDto.clientId !== req.user.id
    ) {
      throw new Error('Vous ne pouvez créer une commande que pour vous-même');
    }
    return this.ordersService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Lister les commandes' })
  @ApiResponse({ status: 200, type: OrderListResponseDto })
  async findAll(
    @Query() query: OrderQueryDto,
    @Request() req: { user: CurrentUser },
  ): Promise<OrderListResponseDto> {
    // Les clients ne voient que leurs commandes
    if (req.user.role === UserRole.CLIENT) {
      query.clientId = req.user.id;
    }
    return this.ordersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détail d'une commande" })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async findOne(
    @Param('id') id: string,
    @Request() req: { user: CurrentUser },
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.findOne(id);
    // Les clients ne voient que leurs commandes
    if (req.user.role === UserRole.CLIENT && order.clientId !== req.user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }
    return order;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Mettre à jour une commande' })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateOrderDto,
    @Request() req: { user: CurrentUser },
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.findOne(id);
    // Seul admin ou le propriétaire peut modifier
    if (req.user.role !== UserRole.ADMIN && order.clientId !== req.user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }
    return this.ordersService.update(id, updateDto);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Mettre à jour le statut de commande' })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdateOrderStatusDto,
    @Request() req: { user: CurrentUser },
  ): Promise<OrderResponseDto> {
    return this.ordersService.updateStatus(id, statusDto, req.user.id);
  }

  @Patch(':id/payment-status')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mettre à jour le statut de paiement' })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdatePaymentStatusDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.updatePaymentStatus(id, statusDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer une commande (soft delete)' })
  @ApiResponse({ status: 204 })
  async remove(
    @Param('id') id: string,
    @Request() req: { user: CurrentUser },
  ): Promise<void> {
    const order = await this.ordersService.findOne(id);
    // Seul admin ou le propriétaire peut supprimer
    if (req.user.role !== UserRole.ADMIN && order.clientId !== req.user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }
    return this.ordersService.remove(id);
  }
}
