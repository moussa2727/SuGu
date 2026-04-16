// src/modules/notifications/notifications.service.ts
import {
  Injectable,
  NotFoundException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateNotificationDto, UpdateNotificationDto } from './dto';
import {
  PaginationUtil,
  PaginatedResult,
} from '../common/utils/pagination.util';
import {
  Notification,
  NotificationChannel,
  NotificationStatus,
  Prisma,
} from '@prisma/client';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(createNotificationDto: CreateNotificationDto) {
    this.logger.log(
      `Creating notification for user ${createNotificationDto.userId}`,
    );

    const notification = await this.prisma.notification.create({
      data: {
        userId: createNotificationDto.userId,
        title: createNotificationDto.title,
        message: createNotificationDto.content,
        type: createNotificationDto.type,
        channel: NotificationChannel.EMAIL,
        data: (createNotificationDto.data ??
          null) as unknown as Prisma.InputJsonValue,
        status: NotificationStatus.PENDING,
      },
    });

    return notification;
  }

  async findAll(
    userId: string,
    params: { page: number; limit: number },
    unreadOnly: boolean = false,
  ): Promise<PaginatedResult<Notification>> {
    const { page, limit } = params;
    const skip = PaginationUtil.getSkip(page, limit);
    const take = PaginationUtil.getTake(limit);

    const where: Prisma.NotificationWhereInput = { userId };
    if (unreadOnly) {
      where.status = NotificationStatus.PENDING;
      where.isRead = false;
    }

    const [data, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return PaginationUtil.paginate(data, total, { page, limit });
  }

  async findOne(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.userId !== userId) {
      throw new ForbiddenException('Cannot access this notification');
    }

    return notification;
  }

  async markAsRead(id: string, userId: string) {
    await this.findOne(id, userId);

    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async update(
    id: string,
    updateNotificationDto: UpdateNotificationDto,
    userId: string,
  ) {
    await this.findOne(id, userId);

    const updateData: Prisma.NotificationUpdateInput = {
      ...(updateNotificationDto.title && {
        title: updateNotificationDto.title,
      }),
      ...(updateNotificationDto.content && {
        message: updateNotificationDto.content,
      }),
      ...(updateNotificationDto.type && { type: updateNotificationDto.type }),
      ...(updateNotificationDto.channel && {
        channel: updateNotificationDto.channel,
      }),
      ...(updateNotificationDto.data !== undefined && {
        data: (updateNotificationDto.data ??
          null) as unknown as Prisma.InputJsonValue,
      }),
      ...(updateNotificationDto.status && {
        status: updateNotificationDto.status,
      }),
      ...(updateNotificationDto.readAt !== undefined && {
        readAt: updateNotificationDto.readAt,
      }),
      ...(updateNotificationDto.sentAt !== undefined && {
        sentAt: updateNotificationDto.sentAt,
      }),
    };

    return this.prisma.notification.update({
      where: { id },
      data: updateData,
    });
  }

  async delete(id: string, userId: string) {
    await this.findOne(id, userId);

    await this.prisma.notification.delete({
      where: { id },
    });
  }

  async remove(id: string, userId: string) {
    return this.delete(id, userId);
  }

  async removeAll(userId: string) {
    return this.prisma.notification.deleteMany({
      where: { userId },
    });
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: {
        userId,
        status: NotificationStatus.PENDING,
        isRead: false,
      },
    });
  }

  async countUnread(userId: string): Promise<number> {
    return this.getUnreadCount(userId);
  }

  async getStatistics(userId: string) {
    const [total, pending, sent, failed] = await Promise.all([
      this.prisma.notification.count({
        where: { userId },
      }),
      this.prisma.notification.count({
        where: { userId, status: NotificationStatus.PENDING },
      }),
      this.prisma.notification.count({
        where: { userId, status: NotificationStatus.SENT },
      }),
      this.prisma.notification.count({
        where: { userId, status: NotificationStatus.FAILED },
      }),
    ]);

    return {
      total,
      pending,
      sent,
      failed,
    };
  }
}
