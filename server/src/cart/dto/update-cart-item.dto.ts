import { IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCartItemDto {
  @ApiProperty({
    example: 3,
    description: 'Nouvelle quantité',
    minimum: 1,
    maximum: 100,
  })
  @IsInt({ message: 'La quantité doit être un nombre entier' })
  @Min(1, { message: 'La quantité doit être au moins 1' })
  @Max(100, { message: 'La quantité ne peut pas dépasser 100' })
  quantity!: number;
}
