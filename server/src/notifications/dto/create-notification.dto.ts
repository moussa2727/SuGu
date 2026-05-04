import {
  IsString,
  IsUUID,
  IsOptional,
  IsEnum,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  NotificationType,
  NotificationChannel,
  NotificationStatus,
} from '@prisma/client';

export class CreateNotificationDto {
  @ApiProperty({ description: 'Recipient user ID' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ example: 'New delivery', description: 'Notification title' })
  @IsString()
  title!: string;

  @ApiProperty({
    example: 'A new delivery has been assigned to you',
    description: 'Notification content',
  })
  @IsString()
  message!: string;

  @ApiProperty({
    enum: NotificationType,
    description: 'Notification type',
  })
  @IsEnum(NotificationType)
  type!: NotificationType;

  @ApiPropertyOptional({
    enum: NotificationChannel,
    default: NotificationChannel.IN_APP,
  })
  @IsOptional()
  @IsEnum(NotificationChannel)
  channel?: NotificationChannel;

  @ApiPropertyOptional({ description: 'Resource type' })
  @IsOptional()
  @IsString()
  resourceType?: string;

  @ApiPropertyOptional({ description: 'Resource ID' })
  @IsOptional()
  @IsString()
  resourceId?: string;

  @ApiPropertyOptional({
    enum: NotificationStatus,
    default: NotificationStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;
}
