import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateReviewDto } from './create-review.dto';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateReviewDto extends PartialType(
  PickType(CreateReviewDto, ['rating', 'title', 'comment'] as const),
) {}

export class ModerateReviewDto {
  @ApiPropertyOptional({ example: true, description: 'Visible' })
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Vérifié' })
  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;
}
