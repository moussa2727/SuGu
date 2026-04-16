import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class MarkReadDto {
  @ApiPropertyOptional({
    example: true,
    description: 'Mark all notifications as read',
  })
  @IsOptional()
  all?: boolean;

  @ApiPropertyOptional({
    description: 'Specific notification ID to mark as read (when all is false)',
  })
  @IsOptional()
  @IsUUID()
  notificationId?: string;
}
