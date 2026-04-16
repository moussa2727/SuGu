import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentStatus, PaymentMethod, PaymentProvider } from '@prisma/client';

export class PaymentResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'order-uuid' })
  orderId!: string;

  @ApiProperty({ example: 100.5 })
  amount!: number;

  @ApiProperty({ example: 'MAD' })
  currency!: string;

  @ApiProperty({ example: 'CARD', enum: PaymentMethod })
  method!: PaymentMethod;

  @ApiPropertyOptional({ example: 'STRIPE', enum: PaymentProvider })
  provider?: PaymentProvider;

  @ApiProperty({ example: 'PENDING', enum: PaymentStatus })
  status!: PaymentStatus;

  @ApiPropertyOptional({ example: 'ref-123' })
  transactionRef?: string;

  @ApiPropertyOptional({ example: '2024-01-01T00:00:00Z' })
  paidAt?: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  createdAt!: Date;
}

export class PaymentListResponseDto {
  @ApiProperty({ type: [PaymentResponseDto] })
  data!: PaymentResponseDto[];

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
