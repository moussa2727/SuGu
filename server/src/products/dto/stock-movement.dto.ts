import { IsNumber, IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StockMovementDto {
  @ApiProperty({ example: 10, description: 'Quantité à ajouter/retirer' })
  @IsNumber()
  quantity!: number;

  @ApiProperty({
    example: 'ADD',
    description: 'Type de mouvement: ADD ou REMOVE',
    enum: ['ADD', 'REMOVE'],
  })
  @IsEnum(['ADD', 'REMOVE'])
  type!: 'ADD' | 'REMOVE';

  @ApiPropertyOptional({
    example: 'Ajustement inventaire',
    description: 'Raison du mouvement',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    example: 'INV-2024-001',
    description: 'Référence du mouvement',
  })
  @IsOptional()
  @IsString()
  reference?: string;
}
