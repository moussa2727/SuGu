import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreatePaymentDto } from './create-payment.dto';
import { IsUUID, IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentStatus } from '@prisma/client';

export class UpdatePaymentDto extends PartialType(
  PickType(CreatePaymentDto, [
    'amount',
    'currency',
    'method',
    'provider',
    'transactionRef',
    'metadata',
  ] as const),
) {
  @ApiPropertyOptional({ example: 'uuid', description: 'ID du paiement' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdatePaymentStatusDto {
  @ApiPropertyOptional({ example: 'PAID', description: 'Statut du paiement' })
  @IsEnum(PaymentStatus)
  status!: PaymentStatus;
}
