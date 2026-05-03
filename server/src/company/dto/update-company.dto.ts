import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateCompanyDto } from './create-company.dto';
import {
  IsOptional,
  IsBoolean,
  IsString,
  IsNumber,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

// UpdateCompanyDto : tous les champs optionnels SAUF commissionRate
// commissionRate est géré séparément via UpdateCommissionRateDto (ADMIN uniquement)
export class UpdateCompanyDto extends PartialType(
  OmitType(CreateCompanyDto, ['commissionRate'] as const),
) {
  // commissionRate accessible uniquement via ce DTO séparé — ADMIN uniquement
  // Le service vérifie que seul l'ADMIN peut passer ce champ
  @ApiPropertyOptional({
    example: 7.5,
    description: "Taux de commission — modifiable uniquement par l'ADMIN",
    minimum: 2.5,
  })
  @IsOptional()
  @IsNumber({}, { message: 'Le taux de commission doit être un nombre' })
  @Min(2.5, { message: 'Le taux de commission minimum est de 2.5%' })
  commissionRate?: number;
}

export class UpdateCompanyStatusDto {
  @ApiPropertyOptional({
    example: true,
    description: 'Statut de vérification documentaire de la société',
  })
  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;

  @ApiPropertyOptional({ example: 'Documents conformes vérifiés' })
  @IsOptional()
  @IsString()
  reason?: string;
}
