import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CompanyResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'uuid' })
  userId!: string;

  @ApiProperty({ example: 'Ma Société' })
  companyName!: string;

  @ApiProperty({ example: 'ma-societe' })
  companySlug!: string;

  @ApiPropertyOptional({ example: 'https://logo.png' })
  logoUrl?: string;

  @ApiPropertyOptional({ example: 'Description...' })
  description?: string;

  @ApiPropertyOptional({ example: '123 Rue...' })
  address?: string;

  @ApiPropertyOptional({ example: 'Casablanca' })
  city?: string;

  @ApiProperty({ example: 'MA' })
  country!: string;

  @ApiPropertyOptional({ example: 'https://masociete.ma' })
  website?: string;

  @ApiPropertyOptional({ example: '123456789' })
  siret?: string;

  @ApiProperty({ example: false })
  isVerified!: boolean;

  @ApiPropertyOptional({ example: '2024-01-01T00:00:00Z' })
  verifiedAt?: Date;

  @ApiPropertyOptional({ example: 'uuid' })
  verifiedBy?: string;

  @ApiProperty({ example: 0 })
  totalProducts!: number;

  @ApiProperty({ example: 0 })
  activeProducts!: number;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  updatedAt!: Date;
}

export class CompanyListResponseDto {
  @ApiProperty({ type: [CompanyResponseDto] })
  data!: CompanyResponseDto[];

  @ApiProperty({
    example: { total: 10, page: 1, limit: 10, totalPages: 1 },
  })
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class CompanyStatsDto {
  @ApiProperty({ example: 'uuid' })
  companyId!: string;

  @ApiProperty({ example: 10 })
  totalProducts!: number;

  @ApiProperty({ example: 5 })
  activeProducts!: number;

  @ApiProperty({ example: 3 })
  lowStockProducts!: number;

  @ApiProperty({ example: 1 })
  outOfStockProducts!: number;

  @ApiProperty({ example: 15000.5 })
  totalValueHT!: number;

  @ApiProperty({ example: 18000.6 })
  totalValueTTC!: number;
}
