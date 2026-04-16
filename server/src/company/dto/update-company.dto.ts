import { PartialType } from '@nestjs/mapped-types';
import { CreateCompanyDto } from './create-company.dto';
import { IsUUID, IsOptional, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCompanyDto extends PartialType(CreateCompanyDto) {
  @ApiPropertyOptional({ example: 'uuid', description: 'ID de la société' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdateCompanyStatusDto {
  @ApiPropertyOptional({ example: true, description: 'Statut vérifié' })
  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;
}
