import {
  IsString,
  IsOptional,
  IsEnum,
  IsObject,
  IsDate,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  NotificationType,
  NotificationChannel,
  NotificationStatus,
} from '@prisma/client';

export class UpdateNotificationDto {
  @ApiPropertyOptional({
    example: 'Updated delivery',
    description: 'Notification title',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    example: 'Updated notification content',
    description: 'Notification content',
  })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({
    enum: NotificationType,
    description: 'Notification type',
  })
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @ApiPropertyOptional({
    enum: NotificationChannel,
    description: 'Notification channel',
  })
  @IsOptional()
  @IsEnum(NotificationChannel)
  channel?: NotificationChannel;

  @ApiPropertyOptional({ description: 'Additional notification data' })
  @IsOptional()
  @IsObject()
  data?: Record<string, unknown>;

  @ApiPropertyOptional({
    enum: NotificationStatus,
    description: 'Notification status',
  })
  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;

  @ApiPropertyOptional({ description: 'When the notification was read' })
  @IsOptional()
  @IsDate()
  readAt?: Date;

  @ApiPropertyOptional({ description: 'When the notification was sent' })
  @IsOptional()
  @IsDate()
  sentAt?: Date;
}
