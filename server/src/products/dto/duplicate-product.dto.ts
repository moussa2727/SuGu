// ============================================================================
// DUPLICATE PRODUCT DTO - Pour la duplication d'un produit
// ============================================================================

import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class DuplicateProductDto {
  @ApiPropertyOptional({
    example: 'iPhone 15 Pro (Copie)',
    description: 'Nouveau nom du produit dupliqué',
  })
  @IsOptional()
  @IsString()
  newName?: string;
}
