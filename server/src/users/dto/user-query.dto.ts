// ============================================================================
// USER QUERY DTO - Pour les paramètres de requête (filtres, pagination)
// ============================================================================

import {
  IsOptional,
  IsEnum,
  IsBoolean,
  IsString,
  IsInt,
  Min,
  Max,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class UserQueryDto {
  @ApiPropertyOptional({
    enum: UserRole,
    description: 'Filtrer par rôle',
    example: UserRole.CLIENT,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Le rôle doit être CLIENT, MANAGER ou ADMIN' })
  role?: UserRole;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Filtrer par statut actif',
    example: true,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    type: String,
    description: 'Recherche textuelle (email, nom, prénom, téléphone)',
    example: 'jean',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    type: Number,
    description: 'Page numéro',
    default: 1,
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    type: Number,
    description: "Nombre d'éléments par page (max 100)",
    default: 10,
    example: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    type: String,
    description: 'Champ de tri',
    default: 'createdAt',
    example: 'createdAt',
  })
  @IsOptional()
  @IsString()
  @IsIn([
    'createdAt',
    'email',
    'firstName',
    'lastName',
    'loginCount',
    'updatedAt',
  ])
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({
    type: String,
    description: 'Ordre de tri',
    default: 'desc',
    example: 'desc',
  })
  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}
