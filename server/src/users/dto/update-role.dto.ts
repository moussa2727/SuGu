// ============================================================================
// UPDATE ROLE DTO - Pour le changement de rôle d'un utilisateur
// ============================================================================

import { IsEnum, IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class UpdateRoleDto {
  @ApiProperty({
    enum: UserRole,
    description: "Nouveau rôle de l'utilisateur",
    example: UserRole.MANAGER,
  })
  @IsEnum(UserRole, { message: 'Le rôle doit être CLIENT ou MANAGER' })
  @IsNotEmpty({ message: 'Le rôle est requis' })
  role!: UserRole;

  @ApiPropertyOptional({
    description:
      'Raison du changement de rôle (obligatoire pour rétrogradation)',
    example: 'Rétrogradation suite à violation des conditions',
  })
  @IsOptional()
  @IsString({ message: 'La raison doit être une chaîne de caractères' })
  reason?: string;
}
