import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LogoutDto {
  @ApiProperty({
    required: false,
    description: 'Token de rafraîchissement à révoquer',
  })
  @IsOptional()
  @IsString()
  refresh_token?: string;
}
