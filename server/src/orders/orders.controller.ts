// ============================================================================
// OrdersController  — /orders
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
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { RolesGuard } from '@/common/guards/roles.guard';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { IdempotencyService } from '@/common/services/idempotency.service';

import {
  CommissionQueryDto,
  CreateOrderDto,
  OrderQueryDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto';
import { OrdersService } from './orders.service';
import { UserRole } from '@prisma/client';

import { InvoiceService } from '@/common/invoice/invoice.service';
import type {
  CurrentUserPayload,
  CurrentUser as CurrentUserType,
} from '@/interfaces/current-user.interface';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly invoiceService: InvoiceService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  // ── POST /orders ─────────────────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles(UserRole.CLIENT)
  @Post()
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les doublons de commande",
    required: true,
  })
  create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `create-order:${user.id}`,
      idempotencyKey,
      () => this.ordersService.create(dto, user),
    );
  }

  // ── GET /orders/commission ────────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @Get('commission')
  getCommissionSummary(
    @Query() query: CommissionQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.ordersService.getCommissionSummary(query, user);
  }

  // ── GET /orders ───────────────────────────────────────────────────────────────

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.CLIENT)
  findAll(
    @Query() query: OrderQueryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.ordersService.findAll(query, user);
  }

  // ── GET /orders/:id ───────────────────────────────────────────────────────────

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.CLIENT)
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.ordersService.findOne(id, user);
  }

  // ── PATCH /orders/:id ─────────────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles(UserRole.CLIENT)
  @Patch(':id')
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les doublons de mise à jour",
    required: true,
  })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `update-order:${id}:${JSON.stringify(dto)}`,
      idempotencyKey,
      () => this.ordersService.update(id, dto, user),
    );
  }

  // ── PATCH /orders/:id/status ──────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @Patch(':id/status')
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les doublons de changement de statut",
    required: true,
  })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `update-order-status:${id}:${dto.orderStatus}`,
      idempotencyKey,
      () => this.ordersService.updateStatus(id, dto, user),
    );
  }

  // ── PATCH /orders/:id/payment ─────────────────────────────────────────────────

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/payment')
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les doublons de mise à jour paiement",
    required: true,
  })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `update-payment-status:${id}:${dto.paymentStatus}`,
      idempotencyKey,
      () => this.ordersService.updatePaymentStatus(id, dto),
    );
  }

  // ── DELETE /orders/:id ────────────────────────────────────────────────────────

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les suppressions multiples",
    required: true,
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `delete-order:${id}`,
      idempotencyKey,
      () => this.ordersService.remove(id, user),
    );
  }

  // ── GET /orders/:id/invoice ───────────────────────────────────────────────────

  @Get(':id/invoice')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CLIENT)
  @ApiBearerAuth()
  async downloadInvoice(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType,
    @Res() res: Response,
  ) {
    const { buffer, filename } = await this.invoiceService.downloadInvoice(
      id,
      user,
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  }

  // ── GET /orders/:id/invoice/check ─────────────────────────────────────────────

  @Get(':id/invoice/check')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CLIENT)
  async checkInvoice(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserType,
  ) {
    const exists = await this.invoiceService.hasInvoice(id, user.id);
    return { exists };
  }

  // ── DELETE /orders/:id/invoice ────────────────────────────────────────────────

  @Delete(':id/invoice')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async deleteInvoice(@Param('id') id: string) {
    await this.invoiceService.deleteInvoice(id, UserRole.ADMIN);
    return { message: 'Facture supprimée' };
  }
}
