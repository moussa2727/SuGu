// ==================== update-review.dto.ts ====================
import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateReviewDto } from './create-review.dto';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

// CLIENT et ADMIN peuvent modifier rating, title, comment
export class UpdateReviewDto extends PartialType(
  PickType(CreateReviewDto, ['rating', 'title', 'comment'] as const),
) {}

// ADMIN uniquement — masquer ou vérifier un avis
export class ModerateReviewDto {
  @ApiPropertyOptional({
    example: false,
    description: "Masquer (false) ou afficher (true) l'avis",
  })
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: "Marquer l'avis comme vérifié",
  })
  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;
}
