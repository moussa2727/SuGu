// ============================================================================
// UPDATE USER STATUS DTO - Pour l'activation/désactivation d'un utilisateur
// ============================================================================

import {
  IsBoolean,
  IsOptional,
  IsString,
  IsDateString,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserStatusDto {
  @ApiProperty({
    example: true,
    description: 'Statut actif du compte',
  })
  @IsBoolean({ message: 'Le statut doit être un booléen' })
  isActive!: boolean;

  @ApiPropertyOptional({
    example: '2024-12-31T23:59:59.000Z',
    description: 'Date de fin de suspension (optionnelle)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La date doit être au format ISO 8601' })
  logoutUntil?: string;

  @ApiPropertyOptional({
    example: 'Violation des conditions générales',
    description: 'Raison de la désactivation/suspension',
  })
  @IsOptional()
  @IsString({ message: 'La raison doit être une chaîne de caractères' })
  reason?: string;
}

export class SuspendUserDto {
  @ApiProperty({
    example: '2024-12-31T23:59:59.000Z',
    description: 'Date de fin de suspension',
  })
  @IsDateString({}, { message: 'La date doit être au format ISO 8601' })
  @IsNotEmpty({ message: 'La date de fin est requise' })
  until!: string;

  @ApiProperty({
    example: "Non-respect des conditions d'utilisation",
    description: 'Raison de la suspension',
  })
  @IsString({ message: 'La raison doit être une chaîne de caractères' })
  @IsNotEmpty({ message: 'La raison est requise' })
  reason!: string;
}
