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
import { CurrentUser } from '../common/decorators/current-user.decorator';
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
import type { CurrentUser as CurrentUserType } from '../interfaces/current-user.interface';

// ============================================================================
// ORDERS CONTROLLER
// ============================================================================

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // ==========================================================================
  // CRÉATION — CLIENT pour soi-même ou ADMIN
  // ==========================================================================

  @Post()
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Créer une nouvelle commande — CLIENT (soi-même) ou ADMIN',
  })
  @ApiResponse({ status: 201, type: OrderResponseDto })
  async create(
    @Body() createDto: CreateOrderDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<OrderResponseDto> {
    // CLIENT ne peut créer que pour lui-même — jamais pour un autre utilisateur
    if (user.role === UserRole.CLIENT && createDto.clientId !== user.id) {
      throw new ForbiddenException(
        'Vous ne pouvez créer une commande que pour vous-même',
      );
    }
    return this.ordersService.create(createDto);
  }

  // ==========================================================================
  // LECTURE
  // ==========================================================================

  @Get()
  @Roles(UserRole.CLIENT, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Lister les commandes selon le rôle' })
  @ApiResponse({ status: 200, type: OrderListResponseDto })
  async findAll(
    @Query() query: OrderQueryDto,
    @CurrentUser() user: CurrentUserType & { managerProfileId?: string },
  ): Promise<OrderListResponseDto> {
    // CLIENT : uniquement ses propres commandes
    if (user.role === UserRole.CLIENT) {
      query.clientId = user.id;
    }

    // MANAGER : uniquement les commandes contenant ses produits
    // managerProfileId doit être exposé dans CurrentUser depuis JwtStrategy
    const managerProfileId =
      user.role === UserRole.MANAGER ? user.managerProfileId : undefined;

    return this.ordersService.findAll({ ...query, managerProfileId });
  }

  @Get(':id')
  @Roles(UserRole.CLIENT, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: "Détail d'une commande" })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType & { managerProfileId?: string },
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.findOne(id);

    // CLIENT : uniquement sa propre commande
    if (user.role === UserRole.CLIENT && order.clientId !== user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }

    // MANAGER : uniquement si la commande contient ses produits
    if (user.role === UserRole.MANAGER) {
      const hasManagerItems = order.items.some(
        (item) => item.managerProfileId === user.managerProfileId,
      );
      if (!hasManagerItems) {
        throw new ForbiddenException('Accès non autorisé');
      }
    }

    return order;
  }

  // ==========================================================================
  // MODIFICATION CONTENU — CLIENT propriétaire ou ADMIN
  // ==========================================================================

  @Put(':id')
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Mettre à jour une commande — propriétaire ou ADMIN',
  })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateOrderDto,
    @CurrentUser() user: CurrentUserType,
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.findOne(id);

    // CLIENT ne peut modifier que sa propre commande
    if (user.role === UserRole.CLIENT && order.clientId !== user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }

    return this.ordersService.update(id, updateDto);
  }

  // ==========================================================================
  // CHANGEMENT STATUT — MANAGER et ADMIN uniquement
  // ==========================================================================

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({
    summary:
      'Mettre à jour le statut — MANAGER ou ADMIN (transitions validées)',
  })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdateOrderStatusDto,
    @CurrentUser() user: CurrentUserType & { managerProfileId?: string },
  ): Promise<OrderResponseDto> {
    // MANAGER : uniquement sur les commandes contenant ses produits
    if (user.role === UserRole.MANAGER) {
      const order = await this.ordersService.findOne(id);
      const hasManagerItems = order.items.some(
        (item) => item.managerProfileId === user.managerProfileId,
      );
      if (!hasManagerItems) {
        throw new ForbiddenException('Accès non autorisé');
      }
    }

    return this.ordersService.updateStatus(id, statusDto, user.id);
  }

  // ==========================================================================
  // STATUT PAIEMENT — ADMIN uniquement
  // ==========================================================================

  @Patch(':id/payment-status')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Mettre à jour le statut de paiement — ADMIN uniquement',
  })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdatePaymentStatusDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.updatePaymentStatus(id, statusDto);
  }

  // ==========================================================================
  // SUPPRESSION — propriétaire ou ADMIN (commande PAID non supprimable)
  // ==========================================================================

  @Delete(':id')
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Supprimer une commande (soft delete) — propriétaire ou ADMIN',
  })
  @ApiResponse({ status: 204 })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType,
  ): Promise<void> {
    const order = await this.ordersService.findOne(id);

    // CLIENT ne peut supprimer que sa propre commande
    if (user.role === UserRole.CLIENT && order.clientId !== user.id) {
      throw new ForbiddenException('Accès non autorisé');
    }

    return this.ordersService.remove(id);
  }
}
