import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class ConvertToOrderDto {
  @ApiProperty({
    example: 'STRIPE',
    description: 'Méthode de paiement',
    enum: PaymentMethod,
  })
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @ApiProperty({
    example: 'Adresse de livraison...',
    description: 'Adresse de livraison (optionnelle si déjà dans le profil)',
    required: false,
  })
  @IsOptional()
  @IsString()
  shippingAddress?: string;

  @ApiProperty({
    example: 'Notes spéciales...',
    description: 'Notes pour la commande',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
