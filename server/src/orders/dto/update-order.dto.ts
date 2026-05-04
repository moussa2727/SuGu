import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateOrderDto } from './create-order.dto';
import { IsUUID, IsOptional, IsEnum, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';

export class UpdateOrderDto extends PartialType(
  PickType(CreateOrderDto, [
    'clientName',
    'clientPhone',
    'clientEmail',
    'shippingCost',
    'discount',
    'orderStatus',
    'paymentStatus',
    'notes',
  ] as const),
) {
  @ApiPropertyOptional({ example: 'uuid', description: 'ID de la commande' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdateOrderStatusDto {
  @ApiPropertyOptional({
    example: 'CONFIRMED',
    description: 'Statut de commande',
  })
  @IsEnum(OrderStatus)
  orderStatus!: OrderStatus;

  @ApiPropertyOptional({
    example: 'Statut modifié par admin',
    description: 'Raison du changement',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdatePaymentStatusDto {
  @ApiPropertyOptional({ example: 'PAID', description: 'Statut de paiement' })
  @IsEnum(PaymentStatus)
  paymentStatus!: PaymentStatus;
}
