import {
  IsString,
  IsOptional,
  IsUrl,
  Length,
  Matches,
  Min,
  IsNumber,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Ma Société', description: 'Nom de la société' })
  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  companyName!: string;

  @ApiPropertyOptional({
    example: 'ma-societe',
    description: 'Slug URL unique (généré automatiquement si absent)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Le slug doit être en kebab-case (ex: ma-societe)',
  })
  companySlug?: string;

  @ApiPropertyOptional({ example: 'https://logo.png' })
  @IsOptional()
  @IsUrl({}, { message: 'Le logo doit être une URL valide' })
  logoUrl?: string;

  @ApiPropertyOptional({ example: 'Description de la société' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '123 Rue des Fleurs' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Casablanca' })
  @IsOptional()
  @IsString()
  @Length(0, 100)
  city?: string;

  @ApiPropertyOptional({
    example: 'MA',
    description: 'Code ISO pays (défaut: MA)',
  })
  @IsOptional()
  @IsString()
  @Length(2, 5)
  country?: string;

  @ApiPropertyOptional({ example: 'https://masociete.ma' })
  @IsOptional()
  @IsUrl({}, { message: 'Le site web doit être une URL valide' })
  website?: string;

  @ApiPropertyOptional({ example: '123456789' })
  @IsOptional()
  @IsString()
  @Length(0, 20)
  siret?: string;

  @ApiProperty({
    example: 5.0,
    description: 'Taux de commission personnalisé — obligatoire, minimum 2.5%',
    minimum: 2.5,
  })
  @IsNumber({}, { message: 'Le taux de commission doit être un nombre' })
  @Min(2.5, { message: 'Le taux de commission minimum est de 2.5%' })
  commissionRate!: number; // Obligatoire — pas @IsOptional()
}
