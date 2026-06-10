// ============================================================================
// ADMIN UPDATE USER DTO - Pour la mise à jour d'un utilisateur par un admin
// ============================================================================

import {
  IsOptional,
  IsString,
  IsEmail,
  MinLength,
  Matches,
  IsEnum,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class AdminUpdateUserDto {
  @ApiPropertyOptional({
    example: 'Jean',
    description: 'Prénom (2 à 50 caractères)',
  })
  @IsOptional()
  @IsString({ message: 'Le prénom doit être une chaîne de caractères' })
  @MinLength(2, { message: 'Le prénom doit contenir au moins 2 caractères' })
  firstName?: string;

  @ApiPropertyOptional({
    example: 'Dupont',
    description: 'Nom (2 à 50 caractères)',
  })
  @IsOptional()
  @IsString({ message: 'Le nom doit être une chaîne de caractères' })
  @MinLength(2, { message: 'Le nom doit contenir au moins 2 caractères' })
  lastName?: string;

  @ApiPropertyOptional({
    example: 'jean.dupont@example.com',
    description: 'Email unique',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Email invalide' })
  email?: string;

  @ApiPropertyOptional({
    example: '+33612345678',
    description: 'Numéro de téléphone',
  })
  @IsOptional()
  @IsString({ message: 'Le téléphone doit être une chaîne de caractères' })
  @Matches(/^\+?[\d\s.\-()]{7,20}$/, {
    message: 'Format de téléphone invalide',
  })
  phone?: string;

  @ApiPropertyOptional({
    example: 'NouveauPassword123!',
    description: 'Nouveau mot de passe',
  })
  @IsOptional()
  @IsString({ message: 'Le mot de passe doit être une chaîne de caractères' })
  @MinLength(8, {
    message: 'Le mot de passe doit contenir au moins 8 caractères',
  })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message:
        'Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial',
    },
  )
  password?: string;

  @ApiPropertyOptional({
    enum: UserRole,
    description: "Rôle de l'utilisateur",
    example: UserRole.MANAGER,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Le rôle doit être CLIENT, MANAGER ou ADMIN' })
  role?: UserRole;

  @ApiPropertyOptional({
    description:
      'Raison du changement de rôle (obligatoire pour rétrogradation)',
    example: 'Rétrogradation suite à violation des conditions',
  })
  @IsOptional()
  @IsString({ message: 'La raison doit être une chaîne de caractères' })
  reason?: string;
}
