// ============================================================================
// CREATE USER DTO - Pour la création d'un utilisateur (inscription)
// ============================================================================

import {
  IsEmail,
  IsString,
  MinLength,
  IsNotEmpty,
  Matches,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({
    example: 'Jean',
    description: 'Prénom (2 à 50 caractères)',
  })
  @IsString({ message: 'Le prénom doit être une chaîne de caractères' })
  @MinLength(2, { message: 'Le prénom doit contenir au moins 2 caractères' })
  @IsNotEmpty({ message: 'Le prénom est requis' })
  firstName!: string;

  @ApiProperty({
    example: 'Dupont',
    description: 'Nom (2 à 50 caractères)',
  })
  @IsString({ message: 'Le nom doit être une chaîne de caractères' })
  @MinLength(2, { message: 'Le nom doit contenir au moins 2 caractères' })
  @IsNotEmpty({ message: 'Le nom est requis' })
  lastName!: string;

  @ApiProperty({
    example: 'jean.dupont@example.com',
    description: 'Email unique',
  })
  @IsEmail({}, { message: 'Email invalide' })
  @IsNotEmpty({ message: "L'email est requis" })
  email!: string;

  @ApiProperty({
    example: '+33612345678',
    description: 'Numéro de téléphone (format international ou local)',
  })
  @IsString({ message: 'Le téléphone doit être une chaîne de caractères' })
  @IsNotEmpty({ message: 'Le téléphone est requis' })
  @Matches(/^\+?[\d\s.\-()]{7,20}$/, {
    message: 'Format de téléphone invalide. Exemples: +33612345678, 0612345678',
  })
  phone!: string;

  @ApiProperty({
    example: 'Password123!',
    description:
      'Mot de passe (8 caractères min, avec majuscule, minuscule, chiffre et caractère spécial)',
  })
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
  @IsNotEmpty({ message: 'Le mot de passe est requis' })
  password!: string;

  @ApiPropertyOptional({
    enum: UserRole,
    example: UserRole.CLIENT,
    description: "Rôle de l'utilisateur (défaut: CLIENT)",
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Le rôle doit être CLIENT, MANAGER ou ADMIN' })
  role?: UserRole;
}
