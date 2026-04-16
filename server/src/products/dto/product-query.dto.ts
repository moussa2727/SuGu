import {
  IsOptional,
  IsString,
  IsUUID,
  IsBoolean,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ProductResponseDto } from './product-response.dto';

export class ProductQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'Page numéro' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, description: 'Items par page' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ example: 'iPhone', description: 'Recherche par nom' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'cat-uuid',
    description: 'Filtrer par catégorie',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    example: 'manager-uuid',
    description: 'Filtrer par manager',
  })
  @IsOptional()
  @IsUUID()
  managerId?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Uniquement produits actifs',
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Alerte stock bas' })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  lowStock?: boolean;

  @ApiPropertyOptional({ example: 'createdAt', description: 'Trier par champ' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ example: 'desc', description: 'Ordre: asc ou desc' })
  @IsOptional()
  @IsString()
  order?: 'asc' | 'desc' = 'desc';
}

export class UpdateStockDto {
  @ApiPropertyOptional({ example: 10, description: 'Nouvelle quantité' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  quantity!: number;

  @ApiPropertyOptional({
    example: 'Réapprovisionnement',
    description: 'Raison',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateProductStatusDto {
  @ApiPropertyOptional({ example: false, description: 'Nouveau statut' })
  @IsBoolean()
  isActive!: boolean;

  @ApiPropertyOptional({
    example: 'Raison de désactivation',
    description: 'Raison',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class StockAlertResponseDto {
  productId!: string;
  productName!: string;
  currentStock!: number;
  threshold!: number;
  managerEmail!: string;
  alertDate!: Date;
}

export class PaginatedStockAlertResponseDto {
  data!: StockAlertResponseDto[];
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class SearchProductsDto {
  @ApiPropertyOptional({ example: 'iphone', description: 'Terme de recherche' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ example: 20, description: 'Limite de résultats' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 20;
}

export class FilterProductsDto {
  @ApiPropertyOptional({ example: 'cat-uuid', description: 'Catégorie' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    example: [10, 100],
    description: 'Fourchette de prix min/max',
  })
  @IsOptional()
  priceRange?: [number, number];

  @ApiPropertyOptional({ example: true, description: 'En stock uniquement' })
  @IsOptional()
  @IsBoolean()
  inStock?: boolean;

  @ApiPropertyOptional({ example: true, description: 'En promotion' })
  @IsOptional()
  @IsBoolean()
  onSale?: boolean;

  @ApiPropertyOptional({ example: 4, description: 'Note minimum' })
  @IsOptional()
  @IsNumber()
  minRating?: number;
}

export class ManagerDeactivationDto {
  @ApiPropertyOptional({
    example: 'Violation des CGV',
    description: 'Raison désactivation',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Désactiver aussi les produits',
  })
  @IsOptional()
  @IsBoolean()
  cascadeDeactivateProducts?: boolean = true;
}

export class ManagerDeactivationResultDto {
  managerId!: string;
  deactivatedAt!: Date;
  productsDeactivated!: number;
  reason!: string;
}

export class ProductFiltersDto {
  @ApiPropertyOptional({ example: 'manager-uuid', description: 'ID manager' })
  @IsOptional()
  @IsUUID()
  managerId?: string;

  @ApiPropertyOptional({ example: 'cat-uuid', description: 'ID catégorie' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: true, description: 'Actif' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: [0, 100], description: 'Fourchette stock' })
  @IsOptional()
  stockRange?: [number, number];

  @ApiPropertyOptional({ example: [10, 1000], description: 'Fourchette prix' })
  @IsOptional()
  priceRange?: [number, number];

  @ApiPropertyOptional({ example: true, description: 'En promo' })
  @IsOptional()
  @IsBoolean()
  hasDiscount?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Stock bas' })
  @IsOptional()
  @IsBoolean()
  lowStock?: boolean;

  @ApiPropertyOptional({
    example: '2025-01-01',
    description: 'Date création début',
  })
  @IsOptional()
  @IsString()
  createdAfter?: string;

  @ApiPropertyOptional({
    example: '2025-01-31',
    description: 'Date création fin',
  })
  @IsOptional()
  @IsString()
  createdBefore?: string;

  @ApiPropertyOptional({
    example: ['name', 'createdAt'],
    description: 'Trier par',
  })
  @IsOptional()
  @IsString({ each: true })
  sortBy?: string[];

  @ApiPropertyOptional({ example: 'desc', description: 'Ordre' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}

export class ProductRecommendationsDto {
  @ApiPropertyOptional({ example: 'prod-uuid', description: 'ID produit' })
  @IsUUID()
  productId!: string;

  @ApiPropertyOptional({ example: 5, description: 'Nombre' })
  @IsOptional()
  @IsNumber()
  limit?: number = 5;

  @ApiPropertyOptional({ example: 'similar', description: 'Type' })
  @IsOptional()
  @IsString()
  type?: 'similar' | 'complementary' | 'trending';
}

export class RecommendationsResultDto {
  productId!: string;
  recommendations!: ProductResponseDto[];
  basedOn!: string;
}
