import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';

export class OrderItemResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'product-uuid' })
  productId!: string;

  @ApiProperty({ example: 'Nom du produit' })
  productName!: string;

  @ApiProperty({ example: 100.5 })
  unitPrice!: number;

  @ApiProperty({ example: 2 })
  quantity!: number;

  @ApiProperty({ example: 201 })
  subtotal!: number;

  @ApiPropertyOptional({ example: 'manager-uuid' })
  managerProfileId?: string;

  @ApiPropertyOptional({ example: "Nom de l'entreprise" })
  companyName?: string;

  @ApiPropertyOptional({ example: 'entreprise-slug' })
  companySlug?: string;
}

export class OrderHistoryResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'PENDING' })
  status!: string;

  @ApiPropertyOptional({ example: 'Commande créée' })
  description?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  changedBy?: string;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  createdAt!: Date;
}

export class OrderResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'ORD-2024-001' })
  orderNumber!: string;

  @ApiProperty({ example: 'uuid' })
  clientId!: string;

  @ApiProperty({ example: 'John Doe' })
  clientName!: string;

  @ApiProperty({ example: '+212600000000' })
  clientPhone!: string;

  @ApiProperty({ example: 'client@example.com' })
  clientEmail!: string;

  @ApiProperty({ example: 201 })
  subtotal!: number;

  @ApiProperty({ example: 20 })
  shippingCost!: number;

  @ApiProperty({ example: 0 })
  taxAmount!: number;

  @ApiProperty({ example: 0 })
  discount!: number;

  @ApiProperty({ example: 221 })
  totalAmount!: number;

  @ApiProperty({ example: 'PENDING', enum: OrderStatus })
  orderStatus!: OrderStatus;

  @ApiProperty({ example: 'PENDING', enum: PaymentStatus })
  paymentStatus!: PaymentStatus;

  @ApiPropertyOptional({ example: 'En préparation' })
  deliveryStatus?: string;

  @ApiPropertyOptional({
    example: 'uuid',
    description: 'ID du manager (vendeur) principal de la commande',
  })
  managerProfileId?: string;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items!: OrderItemResponseDto[];

  @ApiProperty({ type: [OrderHistoryResponseDto] })
  history?: OrderHistoryResponseDto[];

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  updatedAt!: Date;
}

export class OrderListResponseDto {
  @ApiProperty({ type: [OrderResponseDto] })
  data!: OrderResponseDto[];

  @ApiProperty({
    example: { total: 10, page: 1, limit: 10, totalPages: 1 },
  })
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
