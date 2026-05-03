// ============================================================================
// ORDER EXPORT DTO - Pour l'export des commandes (CSV, Excel, PDF)
// ============================================================================

import {
  IsOptional,
  IsEnum,
  IsUUID,
  IsDateString,
  IsString,
  IsIn,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';

export enum ExportFormat {
  CSV = 'csv',
  EXCEL = 'xlsx',
  PDF = 'pdf',
}

export class OrderExportDto {
  @ApiPropertyOptional({
    enum: ExportFormat,
    description: "Format d'export",
    default: ExportFormat.CSV,
    example: ExportFormat.CSV,
  })
  @IsOptional()
  @IsEnum(ExportFormat, { message: 'Le format doit être csv, xlsx ou pdf' })
  format?: ExportFormat = ExportFormat.CSV;

  @ApiPropertyOptional({
    example: '2024-01-01',
    description: 'Date de début (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La date de début doit être au format ISO' })
  startDate?: string;

  @ApiPropertyOptional({
    example: '2024-12-31',
    description: 'Date de fin (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La date de fin doit être au format ISO' })
  endDate?: string;

  @ApiPropertyOptional({
    enum: OrderStatus,
    description: 'Filtrer par statut de commande',
  })
  @IsOptional()
  @IsEnum(OrderStatus, {
    message: 'Le statut de commande doit être une valeur valide',
  })
  orderStatus?: OrderStatus;

  @ApiPropertyOptional({
    enum: PaymentStatus,
    description: 'Filtrer par statut de paiement',
  })
  @IsOptional()
  @IsEnum(PaymentStatus, {
    message: 'Le statut de paiement doit être une valeur valide',
  })
  paymentStatus?: PaymentStatus;

  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Filtrer par ID manager',
  })
  @IsOptional()
  @IsUUID(4, { message: "L'ID manager doit être un UUID valide" })
  managerId?: string;

  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174001',
    description: 'Filtrer par ID client',
  })
  @IsOptional()
  @IsUUID(4, { message: "L'ID client doit être un UUID valide" })
  clientId?: string;

  @ApiPropertyOptional({
    example: ['orderNumber', 'createdAt', 'totalAmount'],
    description: "Colonnes à inclure dans l'export",
    type: [String],
  })
  @IsOptional()
  @IsString({ each: true })
  columns?: string[];

  @ApiPropertyOptional({
    example: true,
    description: 'Inclure les détails des articles',
    default: true,
  })
  @IsOptional()
  includeItems?: boolean = true;

  @ApiPropertyOptional({
    example: true,
    description: "Inclure l'historique des statuts",
    default: false,
  })
  @IsOptional()
  includeHistory?: boolean = false;

  @ApiPropertyOptional({
    example: 'fr',
    description: "Langue de l'export (fr/en)",
    default: 'fr',
  })
  @IsOptional()
  @IsIn(['fr', 'en'], { message: 'La langue doit être fr ou en' })
  locale?: string = 'fr';
}

export class OrderExportResponseDto {
  @ApiProperty({
    example: 'https://storage.example.com/exports/orders_20240115.csv',
  })
  url!: string;

  @ApiProperty({ example: 'orders_20240115.csv' })
  filename!: string;

  @ApiProperty({ example: 1250 })
  fileSize!: number;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  expiresAt!: Date;

  @ApiProperty({ example: 150 })
  totalOrders!: number;

  @ApiProperty({ example: 'csv' })
  format!: string;
}

export class OrderSummaryExportDto {
  @ApiProperty({ example: 'ORD-2024-0001' })
  orderNumber!: string;

  @ApiProperty({ example: 'Jean Dupont' })
  clientName!: string;

  @ApiProperty({ example: 'jean.dupont@example.com' })
  clientEmail!: string;

  @ApiProperty({ example: '2024-01-15' })
  orderDate!: string;

  @ApiProperty({ example: 3 })
  itemsCount!: number;

  @ApiProperty({ example: 2409.97 })
  totalAmount!: number;

  @ApiProperty({ example: 'PAID' })
  paymentStatus!: string;

  @ApiProperty({ example: 'DELIVERED' })
  orderStatus!: string;
}

export class OrderExportFileDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Fichier exporté',
  })
  data!: Buffer | string;

  @ApiProperty({ example: 'orders_20240115.csv' })
  filename!: string;

  @ApiProperty({ example: 'text/csv' })
  contentType!: string;
}
