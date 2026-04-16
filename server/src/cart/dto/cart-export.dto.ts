import { IsString, IsObject, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CartExportMetadataDto {
  @ApiPropertyOptional({
    description: 'User agent du navigateur',
    example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  })
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiPropertyOptional({
    description: 'Plateforme du client',
    example: 'Win32',
  })
  @IsOptional()
  @IsString()
  platform?: string;
}

export class CartExportDto {
  @ApiPropertyOptional({
    description: "Version du format d'export",
    example: '1.0.0',
  })
  @IsString({ message: 'La version est requise' })
  version!: string;

  @ApiProperty({
    description: "Date d'export au format ISO",
    example: '2024-01-15T10:30:00.000Z',
  })
  @IsString({ message: "La date d'export doit être au format ISO" })
  exportedAt!: string;

  @ApiProperty({
    description: 'Données du panier',
    type: Object,
  })
  @IsObject({ message: 'Les données du panier sont requises' })
  cart!: Record<string, unknown>;

  @ApiPropertyOptional({
    description: "Métadonnées de l'export",
    type: CartExportMetadataDto,
  })
  @IsOptional()
  metadata?: CartExportMetadataDto;
}
