import {
  IsString,
  IsUUID,
  IsOptional,
  IsEnum,
  IsObject,
  IsDate,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
// Using string literals for now to avoid type resolution issues
// These should match the Prisma schema enum values
type NotificationType =
  | 'DELIVERY'
  | 'ORDER_STATUS'
  | 'STOCK_ALERT'
  | 'SYSTEM'
  | 'MARKETING';
type NotificationChannel = 'EMAIL';
type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'READ';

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
  content!: string;

  @ApiProperty({
    enum: ['DELIVERY', 'ORDER_STATUS', 'STOCK_ALERT', 'SYSTEM', 'MARKETING'],
    description: 'Notification type',
  })
  @IsEnum(['DELIVERY', 'ORDER_STATUS', 'STOCK_ALERT', 'SYSTEM', 'MARKETING'])
  type!: NotificationType;

  @ApiPropertyOptional({
    enum: ['EMAIL'],
    default: 'EMAIL',
  })
  @IsOptional()
  @IsEnum(['EMAIL'])
  channel?: NotificationChannel;

  @ApiPropertyOptional({ description: 'Additional notification data' })
  @IsOptional()
  @IsObject()
  data?: Record<string, unknown>;

  @ApiPropertyOptional({
    enum: ['PENDING', 'SENT', 'FAILED', 'READ'],
    default: 'PENDING',
  })
  @IsOptional()
  @IsEnum(['PENDING', 'SENT', 'FAILED', 'READ'])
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
