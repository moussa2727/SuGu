import { IsString, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CartReservationDto {
  @ApiProperty({
    description: 'ID du panier à réserver',
    example: 'cart-uuid',
  })
  @IsString({ message: "L'ID du panier doit être une chaîne de caractères" })
  cartId!: string;

  @ApiProperty({
    description: 'Durée de la réservation en minutes',
    example: 30,
    minimum: 5,
    maximum: 1440,
  })
  @IsInt({ message: 'La durée doit être un nombre entier' })
  @Min(5, { message: 'La durée minimale est de 5 minutes' })
  @Max(1440, { message: 'La durée maximale est de 24 heures (1440 minutes)' })
  durationMinutes!: number;
}
