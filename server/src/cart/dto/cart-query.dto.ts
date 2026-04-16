import { IsOptional, IsEnum, IsString, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum CartSortBy {
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt',
  TOTAL_AMOUNT = 'totalAmount',
  TOTAL_ITEMS = 'totalItems',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export class CartQueryDto {
  @ApiPropertyOptional({
    description: 'Filtrer par ID utilisateur',
    example: 'user-uuid',
  })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({
    description: "Nombre minimum d'articles",
    example: 1,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Le minimum doit être un nombre entier' })
  @Min(0, { message: 'Le minimum ne peut pas être négatif' })
  minItems?: number;

  @ApiPropertyOptional({
    description: "Nombre maximum d'articles",
    example: 50,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Le maximum doit être un nombre entier' })
  @Min(0, { message: 'Le maximum ne peut pas être négatif' })
  maxItems?: number;

  @ApiPropertyOptional({
    description: 'Montant minimum du panier',
    example: 0,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Le montant minimum doit être un nombre' })
  @Min(0, { message: 'Le montant minimum ne peut pas être négatif' })
  minAmount?: number;

  @ApiPropertyOptional({
    description: 'Montant maximum du panier',
    example: 10000,
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Le montant maximum doit être un nombre' })
  @Min(0, { message: 'Le montant maximum ne peut pas être négatif' })
  maxAmount?: number;

  @ApiPropertyOptional({
    description: 'Date de création minimale (YYYY-MM-DD)',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsString()
  createdAfter?: string;

  @ApiPropertyOptional({
    description: 'Date de création maximale (YYYY-MM-DD)',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsString()
  createdBefore?: string;

  @ApiPropertyOptional({
    description: 'Champ de tri',
    enum: CartSortBy,
    example: CartSortBy.CREATED_AT,
  })
  @IsOptional()
  @IsEnum(CartSortBy, {
    message: 'Le champ de tri doit être parmi les valeurs autorisées',
  })
  sortBy?: CartSortBy;

  @ApiPropertyOptional({
    description: 'Ordre de tri',
    enum: SortOrder,
    example: SortOrder.DESC,
  })
  @IsOptional()
  @IsEnum(SortOrder, {
    message: "L'ordre de tri doit être asc ou desc",
  })
  sortOrder?: SortOrder;

  @ApiPropertyOptional({
    description: 'Page pour la pagination',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La page doit être un nombre entier' })
  @Min(1, { message: 'La page doit être au moins 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Nombre de résultats par page',
    example: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La limite doit être un nombre entier' })
  @Min(1, { message: 'La limite doit être au moins 1' })
  @Max(100, { message: 'La limite ne peut pas dépasser 100' })
  limit?: number = 20;
}
