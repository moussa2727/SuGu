import {
  IsString,
  IsUUID,
  IsNumber,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  Min,
  IsEmail,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';

class CreateOrderItemDto {
  @ApiProperty({ example: 'product-uuid', description: 'ID du produit' })
  @IsUUID()
  productId!: string;

  @ApiProperty({
    example: 'Nom du produit',
    description: 'Nom du produit (snapshot)',
  })
  @IsString()
  productName!: string;

  @ApiProperty({
    example: 100.5,
    description: 'Prix unitaire',
  })
  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @ApiProperty({
    example: 2,
    description: 'Quantité',
  })
  @IsNumber()
  @Min(1)
  quantity!: number;
}

export class CreateOrderDto {
  @ApiProperty({ example: 'uuid', description: 'ID du client' })
  @IsUUID()
  clientId!: string;

  @ApiProperty({ example: 'John Doe', description: 'Nom du client' })
  @IsString({ message: 'Le nom du client doit être une chaîne' })
  @MinLength(1, { message: 'Le nom du client est requis' })
  clientName!: string;

  @ApiProperty({ example: '+212600000000', description: 'Téléphone du client' })
  @IsString({ message: 'Le téléphone doit être une chaîne' })
  @MinLength(1, { message: 'Le téléphone du client est requis' })
  clientPhone!: string;

  @ApiProperty({
    example: 'client@example.com',
    description: 'Email du client',
  })
  @IsEmail({}, { message: 'Email du client invalide' })
  clientEmail!: string;

  @ApiPropertyOptional({ example: 0, description: 'Frais de livraison' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  shippingCost?: number;

  @ApiPropertyOptional({ example: 0, description: 'Remise' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @ApiPropertyOptional({ example: 'Commentaire de commande' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: 'PENDING',
    description: 'Statut de commande',
  })
  @IsOptional()
  @IsEnum(OrderStatus)
  orderStatus?: OrderStatus;

  @ApiPropertyOptional({
    example: 'PENDING',
    description: 'Statut de paiement',
  })
  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @ApiProperty({
    type: [CreateOrderItemDto],
    description: 'Articles de la commande',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];
}
