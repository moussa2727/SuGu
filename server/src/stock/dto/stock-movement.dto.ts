import {
  IsNumber,
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsArray,
  IsDateString,
  IsPositive,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StockMovementType, AlertFrequency } from '@prisma/client';

export class StockMovementDto {
  @ApiProperty({ example: 10, description: 'Quantité du mouvement' })
  @IsNumber()
  quantity!: number;

  @ApiProperty({
    description: 'Type de mouvement de stock',
    enum: StockMovementType,
    example: StockMovementType.ORDER,
  })
  @IsEnum(StockMovementType)
  type!: StockMovementType;

  @ApiPropertyOptional({
    example: 'Ajustement inventaire',
    description: 'Raison du mouvement',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    example: 'INV-2024-001',
    description: 'Référence du mouvement (numéro de commande, facture, etc.)',
  })
  @IsOptional()
  @IsString()
  reference?: string;
}

export class StockAdjustmentDto {
  @ApiProperty({ example: 25, description: 'Nouvelle quantité de stock' })
  @IsNumber()
  newQuantity!: number;

  @ApiPropertyOptional({
    example: 'Correction inventaire après comptage physique',
    description: "Raison de l'ajustement",
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class StockAlertConfigDto {
  @ApiPropertyOptional({
    example: 10,
    description: "Seuil d'alerte de stock bas",
  })
  @IsOptional()
  @IsNumber()
  defaultThreshold?: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Activer/désactiver les alertes',
  })
  @IsOptional()
  @IsBoolean()
  enableAlerts?: boolean;

  @ApiPropertyOptional({
    example: AlertFrequency.DAILY,
    description: 'Fréquence des alertes',
    enum: AlertFrequency,
  })
  @IsOptional()
  @IsEnum(AlertFrequency)
  alertFrequency?: AlertFrequency;

  @ApiPropertyOptional({
    example: ['manager@example.com', 'stock@example.com'],
    description: 'Emails de notification supplémentaires',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  notifyEmails?: string[];
}

export class StockHistoryQueryDto {
  @ApiPropertyOptional({
    example: 'prod_123',
    description: 'Filtrer par ID de produit',
  })
  @IsOptional()
  @IsString()
  productId?: string;

  @ApiPropertyOptional({
    example: StockMovementType.ORDER,
    description: 'Filtrer par type de mouvement',
    enum: StockMovementType,
  })
  @IsOptional()
  @IsEnum(StockMovementType)
  type?: StockMovementType;

  @ApiPropertyOptional({
    example: '2024-01-01',
    description: 'Date de début (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2024-12-31',
    description: 'Date de fin (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: 1, description: 'Numéro de page' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  page?: number;

  @ApiPropertyOptional({
    example: 50,
    description: "Nombre d'éléments par page",
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  limit?: number;
}

export class StockAlertQueryDto {
  @ApiPropertyOptional({
    example: false,
    description: 'Filtrer par statut de résolution',
  })
  @IsOptional()
  @IsBoolean()
  isResolved?: boolean;

  @ApiPropertyOptional({ example: 1, description: 'Numéro de page' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  page?: number;

  @ApiPropertyOptional({
    example: 20,
    description: "Nombre d'éléments par page",
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  limit?: number;
}
