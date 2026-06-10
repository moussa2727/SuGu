// favorite.dto.ts - Version avec cookies
// ============================================================================
// FAVORITES DTOs - Version Cookie
// ============================================================================

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsUUID,
  IsOptional,
  IsArray,
  IsNumber,
  IsBoolean,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';

// ==================== REQUESTS ====================

export class AddFavoriteDto {
  @ApiProperty({ description: 'ID du produit à ajouter aux favoris' })
  @IsString()
  @IsUUID()
  productId!: string;
}

export class RemoveFavoriteDto {
  @ApiProperty({ description: 'ID du produit à retirer des favoris' })
  @IsString()
  @IsUUID()
  productId!: string;
}

export class SyncFavoritesDto {
  @ApiProperty({ description: 'Liste des IDs de produits favoris' })
  @IsArray()
  @IsString({ each: true })
  favoriteIds!: string[];
}

export class FavoriteQueryDto {
  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', default: 50 })
  @IsOptional()
  @Type(() => Number)
  limit?: number = 50;
}

// ==================== RESPONSES ====================

export class FavoriteProductDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  slug!: string;

  @ApiProperty()
  price!: number;

  @ApiProperty({ nullable: true })
  discountPrice!: number | null;

  @ApiProperty({ nullable: true })
  photoUrl!: string | null;

  @ApiProperty()
  stockQuantity!: number;

  @ApiProperty()
  isOutOfStock!: boolean;
}

export class FavoriteResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty({ type: FavoriteProductDto })
  product!: FavoriteProductDto;

  @ApiProperty()
  createdAt!: Date;
}

export class FavoritesListResponseDto {
  @ApiProperty({ type: [FavoriteResponseDto] })
  data!: FavoriteResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

export class SyncFavoritesResultDto {
  @ApiProperty({ description: 'Nombre de favoris fusionnés' })
  merged!: number;

  @ApiProperty()
  added!: number;

  @ApiProperty()
  removed!: number;

  @ApiProperty()
  total!: number;
}

export class FavoriteCountDto {
  @ApiProperty()
  count!: number;
}

// ==================== WEBHOOK / REALTIME EVENTS ====================

export class FavoriteRealtimeEventDto {
  @ApiProperty()
  type!: 'added' | 'removed' | 'synced' | 'merged';

  @ApiProperty()
  userId?: string;

  @ApiProperty()
  sessionId?: string;

  @ApiProperty()
  productId?: string;

  @ApiProperty()
  product?: FavoriteProductDto;

  @ApiProperty()
  count?: number;

  @ApiProperty()
  timestamp!: Date;

  @ApiPropertyOptional()
  oldCount?: number;

  @ApiPropertyOptional()
  newCount?: number;
}

export class FavoriteStatusChangeDto {
  @ApiProperty()
  productId!: string;

  @ApiProperty()
  isFavorite!: boolean;

  @ApiProperty()
  count!: number;
}
