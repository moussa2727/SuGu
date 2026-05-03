import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsNumber,
  IsBoolean,
  MinLength,
  MaxLength,
  Min,
  Matches,
  IsUUID,
} from 'class-validator';

export class UpdateCategoryDto {
  @ApiPropertyOptional({
    example: 'Électronique',
    description: 'Nom de la catégorie',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    example: 'electronique',
    description: 'Slug unique (kebab-case)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  // Même contrainte que CreateCategoryDto — cohérence de validation
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Le slug doit être en kebab-case (ex: ma-categorie)',
  })
  slug?: string;

  @ApiPropertyOptional({
    example: 'cat-uuid-parent',
    description: 'ID de la catégorie parente (null pour retirer le parent)',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional({
    example: true,
    description: 'Catégorie active',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 5,
    description: "Nouvel ordre d'affichage (≥ 0)",
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number;
}
