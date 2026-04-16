import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReviewResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'uuid' })
  userId!: string;

  @ApiProperty({ example: 'uuid' })
  productId!: string;

  @ApiProperty({ example: 5 })
  rating!: number;

  @ApiPropertyOptional({ example: 'Excellent produit' })
  title?: string;

  @ApiPropertyOptional({ example: 'Très satisfait...' })
  comment?: string;

  @ApiProperty({ example: false })
  isVerified!: boolean;

  @ApiProperty({ example: true })
  isVisible!: boolean;

  @ApiProperty({ example: 0 })
  likes!: number;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  updatedAt!: Date;

  // User info
  @ApiPropertyOptional({ example: 'Jean' })
  userFirstName?: string;

  @ApiPropertyOptional({ example: 'Dupont' })
  userLastName?: string;
}

export class ReviewListResponseDto {
  @ApiProperty({ type: [ReviewResponseDto] })
  data!: ReviewResponseDto[];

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

export class ProductRatingSummaryDto {
  @ApiProperty({ example: 'prod-uuid' })
  productId!: string;

  @ApiProperty({ example: 4.5 })
  averageRating!: number;

  @ApiProperty({ example: 100 })
  totalReviews!: number;

  @ApiProperty({ example: { 1: 5, 2: 10, 3: 20, 4: 30, 5: 35 } })
  distribution!: Record<number, number>;
}
