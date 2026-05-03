import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateProductDto } from './create-product.dto';
import { IsUUID, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProductDto extends PartialType(
  OmitType(CreateProductDto, ['photoUrl'] as const),
) {
  @ApiProperty({ example: 'prod-uuid', description: 'ID du produit' })
  @IsUUID()
  id!: string;

  @ApiProperty({
    example: 'https://cloudinary.com/...',
    description: 'URL photo (optionnelle en update)',
  })
  photoUrl?: string;

  @ApiProperty({ example: 899.99, description: 'Prix promotionnel' })
  @IsOptional()
  discountPrice?: number;

  @ApiProperty({ example: '2024-12-31', description: 'Date début promotion' })
  @IsOptional()
  discountStart?: string;

  @ApiProperty({ example: '2025-01-31', description: 'Date fin promotion' })
  @IsOptional()
  discountEnd?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Statut actif du produit',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
