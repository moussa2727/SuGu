// ============================================================================
// UPDATE USER DTO - Pour la mise à jour du profil utilisateur
// ============================================================================

import { PartialType, OmitType, PickType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';
import { IsOptional, IsString, MinLength, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * UpdateUserDto - Pour les utilisateurs avec rôle USER (CLIENT ou MANAGER)
 * Tous les champs sont optionnels (PATCH)
 */
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['password'] as const),
) {
  @ApiPropertyOptional({
    example: 'NouveauPassword123!',
    description: 'Nouveau mot de passe (optionnel)',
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
}

/**
 * UpdateProfileDto - Pour les ADMIN uniquement
 * Seuls firstName, lastName, phone et password sont autorisés
 */
export class UpdateProfileDto extends PartialType(
  PickType(CreateUserDto, ['firstName', 'lastName'] as const),
) {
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
    description: 'Nouveau mot de passe (optionnel)',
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
}

/**
 * ChangePasswordDto - Pour le changement de mot de passe
 */
export class ChangePasswordDto {
  @ApiPropertyOptional({
    example: 'AncienPassword123!',
    description: 'Ancien mot de passe',
  })
  @IsString({
    message: "L'ancien mot de passe doit être une chaîne de caractères",
  })
  oldPassword!: string;

  @ApiPropertyOptional({
    example: 'NouveauPassword123!',
    description: 'Nouveau mot de passe',
  })
  @IsString({
    message: 'Le nouveau mot de passe doit être une chaîne de caractères',
  })
  @MinLength(8, {
    message: 'Le nouveau mot de passe doit contenir au moins 8 caractères',
  })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message:
        'Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial',
    },
  )
  newPassword!: string;
}
