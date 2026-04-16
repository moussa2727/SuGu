import {
  IsString,
  IsUUID,
  IsNumber,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod, PaymentProvider, PaymentStatus } from '@prisma/client';

export class CreatePaymentDto {
  @ApiProperty({ example: 'order-uuid', description: 'ID de la commande' })
  @IsUUID()
  orderId!: string;

  @ApiProperty({ example: 100.5, description: 'Montant' })
  @IsNumber()
  amount!: number;

  @ApiPropertyOptional({ example: 'MAD', description: 'Devise' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ example: 'CARD', description: 'Méthode de paiement' })
  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @ApiPropertyOptional({ example: 'STRIPE', description: 'Fournisseur' })
  @IsOptional()
  @IsEnum(PaymentProvider)
  provider?: PaymentProvider;

  @ApiPropertyOptional({ example: 'PENDING', description: 'Statut' })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiPropertyOptional({
    example: 'ref-123',
    description: 'Référence transaction',
  })
  @IsOptional()
  @IsString()
  transactionRef?: string;

  @ApiPropertyOptional({ example: {}, description: 'Métadonnées' })
  @IsOptional()
  metadata?: Record<string, unknown>;
}
