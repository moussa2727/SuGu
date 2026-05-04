// ============================================================================
// OrdersController  — /orders
//
// Route access:
//   POST   /orders               → CLIENT (create for self)
//   GET    /orders               → CLIENT (own) | MANAGER (company items) | ADMIN
//   GET    /orders/commission    → MANAGER | ADMIN
//   GET    /orders/:id           → CLIENT (own) | MANAGER | ADMIN
//   PATCH  /orders/:id           → CLIENT (own, notes only)
//   PATCH  /orders/:id/status    → MANAGER | ADMIN
//   PATCH  /orders/:id/payment   → ADMIN
//   DELETE /orders/:id           → CLIENT (own, non-PAID) | ADMIN
// ============================================================================

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import type { CurrentUserPayload } from '@/interfaces/current-user.interface';

import {
  CommissionQueryDto,
  CreateOrderDto,
  OrderQueryDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto';
import { OrdersService } from './orders.service';

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // ── POST /orders ─────────────────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: CurrentUserPayload) {
    return this.ordersService.create(dto, user);
  }

  // ── GET /orders/commission ────────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles('MANAGER', 'ADMIN')
  @Get('commission')
  getCommissionSummary(
    @Query() query: CommissionQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.ordersService.getCommissionSummary(query, user);
  }

  // ── GET /orders ───────────────────────────────────────────────────────────────

  @Get()
  findAll(
    @Query() query: OrderQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.ordersService.findAll(query, user);
  }

  // ── GET /orders/:id ───────────────────────────────────────────────────────────

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.ordersService.findOne(id, user);
  }

  // ── PATCH /orders/:id ─────────────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles('CLIENT')
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.ordersService.update(id, dto, user);
  }

  // ── PATCH /orders/:id/status ──────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles('MANAGER', 'ADMIN')
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.ordersService.updateStatus(id, dto, user);
  }

  // ── PATCH /orders/:id/payment ─────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Patch(':id/payment')
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.ordersService.updatePaymentStatus(id, dto, user);
  }

  // ── DELETE /orders/:id ────────────────────────────────────────────────────────

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.ordersService.remove(id, user);
  }
}
