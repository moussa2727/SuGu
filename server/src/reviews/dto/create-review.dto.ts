// ==================== create-review.dto.ts ====================
import {
  IsString,
  IsUUID,
  IsInt,
  IsOptional,
  Min,
  Max,
  Length,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ example: 'prod-uuid', description: 'ID du produit' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 5, description: 'Note (1-5)' })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({ example: 'Excellent produit', description: 'Titre' })
  @IsOptional()
  @IsString()
  @Length(3, 150)
  title?: string;

  @ApiPropertyOptional({
    example: 'Très satisfait de ce produit...',
    description: 'Commentaire',
  })
  @IsOptional()
  @IsString()
  comment?: string;
}
