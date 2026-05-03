// ==================== review-response.dto.ts ====================
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReviewResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'uuid' })
  userId!: string;

  @ApiProperty({ example: 'uuid' })
  productId!: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  rating!: number;

  @ApiPropertyOptional({ example: 'Excellent produit' })
  title?: string;

  @ApiPropertyOptional({ example: 'Très satisfait...' })
  comment?: string;

  @ApiProperty({
    example: false,
    description: "L'avis a été vérifié par l'admin",
  })
  isVerified!: boolean;

  @ApiProperty({
    example: true,
    description: "L'avis est visible publiquement",
  })
  isVisible!: boolean;

  @ApiProperty({ example: 12, description: "Nombre de likes sur l'avis" })
  likeCount!: number;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  updatedAt!: Date;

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

  @ApiProperty({
    example: 4.5,
    description: 'Note moyenne (avis visibles uniquement)',
  })
  averageRating!: number;

  @ApiProperty({ example: 100, description: "Nombre total d'avis visibles" })
  totalReviews!: number;

  @ApiProperty({
    example: { 1: 5, 2: 10, 3: 20, 4: 30, 5: 35 },
    description: 'Répartition des notes',
  })
  distribution!: Record<number, number>;
}

export class ToggleLikeResponseDto {
  @ApiProperty({ example: true, description: 'True si liké, false si unliké' })
  liked!: boolean;

  @ApiProperty({ example: 12, description: "Nombre de likes après l'action" })
  likeCount!: number;
}

export class CompanyRatingDto {
  @ApiProperty({
    example: 4.2,
    description: 'Moyenne des moyennes produits (avec au moins 1 avis)',
  })
  averageRating!: number;

  @ApiProperty({
    example: 8,
    description: 'Nombre de produits ayant au moins 1 avis',
  })
  ratedProductCount!: number;

  @ApiProperty({ example: 15, description: 'Nombre total de produits actifs' })
  totalProductCount!: number;
}
