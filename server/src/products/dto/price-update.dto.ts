import {
  IsNumber,
  IsString,
  IsOptional,
  IsPositive,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PriceUpdateDto {
  @ApiProperty({
    example: 99.99,
    description: 'Nouveau prix du produit',
  })
  @IsNumber()
  @IsPositive()
  @Min(0.01)
  price!: number;

  @ApiPropertyOptional({
    example: 79.99,
    description: 'Nouveau prix promotionnel (null pour supprimer)',
    nullable: true,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountPrice?: number | null;

  @ApiPropertyOptional({
    example: 'Ajustement saisonnier',
    description: 'Raison du changement de prix',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
