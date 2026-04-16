import { IsOptional, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CartValidationDto {
  @ApiPropertyOptional({
    description: 'ID du panier à valider',
    example: 'cart-uuid',
  })
  @IsOptional()
  cartId?: string;

  @ApiPropertyOptional({
    description: 'Vérifier la disponibilité en stock',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  checkStock?: boolean;

  @ApiPropertyOptional({
    description: 'Vérifier la cohérence des prix',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  checkPrices?: boolean;

  @ApiPropertyOptional({
    description: 'Vérifier la disponibilité des produits',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  checkAvailability?: boolean;
}
