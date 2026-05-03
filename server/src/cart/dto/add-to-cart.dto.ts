import { IsString, IsInt, Min, Max, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToCartDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID du produit à ajouter au panier',
  })
  @IsString()
  @MinLength(1, { message: "L'ID du produit est requis" })
  productId!: string;

  @ApiProperty({
    example: 2,
    description: 'Quantité à ajouter',
    minimum: 1,
    maximum: 100,
  })
  @IsInt({ message: 'La quantité doit être un nombre entier' })
  @Min(1, { message: 'La quantité doit être au moins 1' })
  @Max(100, { message: 'La quantité ne peut pas dépasser 100' })
  quantity!: number;
}
