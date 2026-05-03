// ============================================================================
// BULK USER OPERATION DTO - Pour les opérations massives sur les utilisateurs
// ============================================================================

import {
  IsArray,
  IsUUID,
  IsNotEmpty,
  ArrayMinSize,
  IsOptional,
  IsString,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BulkUserOperationDto {
  @ApiProperty({
    type: [String],
    description: 'Liste des IDs des utilisateurs',
    example: ['id-1', 'id-2', 'id-3'],
  })
  @IsArray({ message: 'La liste des IDs doit être un tableau' })
  @IsUUID('4', { each: true, message: 'Chaque ID doit être un UUID valide' })
  @ArrayMinSize(1, { message: 'Au moins un ID est requis' })
  @IsNotEmpty({ message: 'La liste des IDs est requise' })
  userIds!: string[];

  @ApiPropertyOptional({
    description: "Raison de l'opération",
    example: 'Nettoyage des comptes inactifs',
  })
  @IsOptional()
  @IsString({ message: 'La raison doit être une chaîne de caractères' })
  reason?: string;
}

export class BulkUserRoleUpdateDto extends BulkUserOperationDto {
  @ApiProperty({
    enum: ['CLIENT', 'MANAGER'],
    description: 'Nouveau rôle pour tous les utilisateurs',
    example: 'MANAGER',
  })
  @IsEnum(['CLIENT', 'MANAGER'], {
    message: 'Le rôle doit être CLIENT ou MANAGER',
  })
  role!: 'CLIENT' | 'MANAGER';
}

export class BulkUserOperationResponseDto {
  @ApiProperty({ example: 5 })
  count!: number;

  @ApiProperty({ example: '5 utilisateur(s) mis à jour' })
  message!: string;

  @ApiPropertyOptional({ type: [String], example: ['id-invalide-1'] })
  failedIds?: string[];
}
