import { IsString, IsOptional, IsUrl, Length, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Ma Société', description: 'Nom de la société' })
  @IsString({ message: 'Le nom doit être une chaîne de caractères' })
  @Length(2, 100, { message: 'Le nom doit contenir entre 2 et 100 caractères' })
  companyName!: string;

  @ApiPropertyOptional({
    example: 'ma-societe',
    description: 'Slug URL unique',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Le slug doit être en kebab-case (ex: ma-societe)',
  })
  companySlug?: string;

  @ApiPropertyOptional({
    example: 'https://logo.png',
    description: 'URL du logo',
  })
  @IsOptional()
  @IsUrl({}, { message: 'Le logo doit être une URL valide' })
  logoUrl?: string;

  @ApiPropertyOptional({
    example: 'Description...',
    description: 'Description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '123 Rue...', description: 'Adresse' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Casablanca', description: 'Ville' })
  @IsOptional()
  @IsString()
  @Length(0, 100)
  city?: string;

  @ApiPropertyOptional({ example: 'MA', description: 'Pays (code ISO)' })
  @IsOptional()
  @IsString()
  @Length(2, 5)
  country?: string;

  @ApiPropertyOptional({
    example: 'https://masociete.ma',
    description: 'Site web',
  })
  @IsOptional()
  @IsUrl({}, { message: 'Le site web doit être une URL valide' })
  website?: string;

  @ApiPropertyOptional({ example: '123456789', description: 'Numéro SIRET' })
  @IsOptional()
  @IsString()
  @Length(0, 20)
  siret?: string;
}
