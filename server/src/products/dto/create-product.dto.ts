import {
  IsString,
  IsOptional,
  IsNumber,
  IsUUID,
  Min,
  Max,
  Length,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class DiscountDto {
  @ApiPropertyOptional({ example: 10, description: 'Pourcentage de réduction' })
  @IsOptional()
  @IsNumber({}, { message: 'Le discount doit être un nombre' })
  @Min(0, { message: 'Le discount ne peut pas être négatif' })
  @Max(100, { message: 'Le discount ne peut pas dépasser 100%' })
  discount?: number;

  @ApiPropertyOptional({
    example: '2024-12-31',
    description: 'Date de début promotion',
  })
  @IsOptional()
  @IsString()
  discountStart?: string;

  @ApiPropertyOptional({
    example: '2025-01-31',
    description: 'Date de fin promotion',
  })
  @IsOptional()
  @IsString()
  discountEnd?: string;
}

export class CreateProductDto {
  @ApiProperty({ example: 'iPhone 15 Pro', description: 'Nom du produit' })
  @IsString({ message: 'Le nom doit être une chaîne de caractères' })
  @Length(2, 200, { message: 'Le nom doit contenir entre 2 et 200 caractères' })
  name!: string;

  @ApiPropertyOptional({ example: 'iphone-15-pro', description: 'Slug URL' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Le slug doit être en kebab-case (ex: mon-produit)',
  })
  slug?: string;

  @ApiPropertyOptional({ example: 'REF-001', description: 'Référence produit' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  reference?: string;

  @ApiPropertyOptional({
    example: 'Description détaillée...',
    description: 'Description produit',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1199.99, description: 'Prix du produit' })
  @IsNumber({}, { message: 'Le prix doit être un nombre' })
  @Min(0.01, { message: 'Le prix doit être supérieur à 0' })
  price!: number;

  @ApiProperty({
    example: 'https://cloudinary.com/...',
    description: 'URL photo principale (obligatoire)',
  })
  @IsString({ message: 'La photo est obligatoire' })
  photoUrl!: string;

  @ApiPropertyOptional({
    example: 'cloud_public_id',
    description: 'ID public de la photo',
  })
  @IsOptional()
  @IsString()
  photoPublicId?: string;

  @ApiProperty({ example: 50, description: 'Quantité en stock' })
  @IsNumber({}, { message: 'La quantité doit être un nombre' })
  @Min(0, { message: 'La quantité ne peut pas être négative' })
  stockQuantity!: number;

  @ApiPropertyOptional({ example: 5, description: "Seuil d'alerte stock bas" })
  @IsOptional()
  @IsNumber({}, { message: 'Le seuil doit être un nombre' })
  @Min(0, { message: 'Le seuil ne peut pas être négatif' })
  lowStockThreshold?: number;

  @ApiPropertyOptional({ type: () => DiscountDto, description: 'Promotion' })
  @IsOptional()
  @ValidateNested()
  @Type(() => DiscountDto)
  discount?: DiscountDto;

  @ApiPropertyOptional({ example: 899.99, description: 'Prix promotionnel' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountPrice?: number;

  @ApiPropertyOptional({
    example: '2024-12-31',
    description: 'Date début promotion',
  })
  @IsOptional()
  @IsString()
  discountStart?: string;

  @ApiPropertyOptional({
    example: '2025-01-31',
    description: 'Date fin promotion',
  })
  @IsOptional()
  @IsString()
  discountEnd?: string;

  @ApiProperty({
    example: 'cat-uuid',
    description: 'ID catégorie (obligatoire)',
  })
  @IsUUID()
  categoryId!: string;

  @ApiPropertyOptional({
    example: ['tag-uuid-1', 'tag-uuid-2'],
    description: 'IDs des tags',
  })
  @IsOptional()
  @IsUUID('4', { each: true })
  tagIds?: string[];

  @ApiPropertyOptional({
    example: 'manager-uuid',
    description: 'ID du manager (pour admin)',
  })
  @IsOptional()
  @IsUUID()
  managerProfileId?: string;

  @ApiPropertyOptional({ example: {}, description: 'Métadonnées de la photo' })
  @IsOptional()
  photoMetadata?: Record<string, unknown>;
}
