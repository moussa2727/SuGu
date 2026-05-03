import {
  IsOptional,
  IsString,
  IsBoolean,
  IsNumber,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO pour les filtres avancés des produits du manager
 * Permet de filtrer par statut, stock, nom, référence, etc.
 */
export class ManagerProductFiltersDto {
  @ApiPropertyOptional({
    example: 'iPhone',
    description: 'Recherche par nom de produit',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'REF-001',
    description: 'Recherche par référence produit',
  })
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Filtrer par statut actif/inactif',
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Inclure les produits supprimés',
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  includeDeleted?: boolean;

  @ApiPropertyOptional({
    example: 10,
    description: 'Stock minimum',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  minStock?: number;

  @ApiPropertyOptional({
    example: 100,
    description: 'Stock maximum',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  maxStock?: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Uniquement produits en stock',
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  inStock?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Uniquement produits en rupture de stock',
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  outOfStock?: boolean;

  @ApiPropertyOptional({
    example: 'cat-uuid',
    description: 'Filtrer par catégorie',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Uniquement produits en promotion',
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  hasDiscount?: boolean;

  @ApiPropertyOptional({
    example: 1,
    description: 'Page numéro',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    description: 'Items par page',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 10;

  @ApiPropertyOptional({
    example: 'createdAt',
    description: 'Trier par champ',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({
    example: 'desc',
    description: 'Ordre: asc ou desc',
  })
  @IsOptional()
  @IsString()
  order?: 'asc' | 'desc' = 'desc';
}
