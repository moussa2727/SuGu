import { IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum ConflictResolution {
  LOCAL = 'local',
  SERVER = 'server',
  MERGE = 'merge',
}

export class CartSyncDto {
  @ApiPropertyOptional({
    description: 'Forcer la synchronisation même si aucune différence détectée',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  forceSync?: boolean;

  @ApiPropertyOptional({
    description: 'Stratégie de résolution des conflits',
    enum: ConflictResolution,
    example: ConflictResolution.MERGE,
    default: ConflictResolution.MERGE,
  })
  @IsOptional()
  @IsEnum(ConflictResolution)
  resolveConflicts?: ConflictResolution;
}
