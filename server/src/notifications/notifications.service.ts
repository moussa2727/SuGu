// src/modules/notifications/notifications.service.ts
import {
  Injectable,
  NotFoundException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import {
  CreateNotificationDto,
  UpdateNotificationDto,
} from '@/notifications/dto';
import {
  Notification,
  NotificationChannel,
  NotificationStatus,
  NotificationType,
  Prisma,
} from '@prisma/client';
import { MailService } from '@/mail/mail.service';
import {
  OrderTemplateData,
  StockAlertTemplateData,
  SystemTemplateData,
  orderStatusTemplate,
  deliveryTemplate,
  stockAlertTemplate,
  systemTemplate,
} from '@/common/templates/orders';
import { PaginatedResult, PaginationUtil } from '@/common/utils';

interface NotificationWithUser extends Notification {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

interface EmailTemplateResult {
  subject: string;
  html: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly MAX_RETRIES = 3;
  private readonly BATCH_SIZE = 10;
  private readonly RATE_LIMIT_PER_HOUR = 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async create(createNotificationDto: CreateNotificationDto) {
    this.logger.log(
      `Creating notification for user ${createNotificationDto.userId}`,
    );

    const notification = await this.prisma.notification.create({
      data: {
        userId: createNotificationDto.userId,
        title: createNotificationDto.title,
        message: createNotificationDto.message,
        type: createNotificationDto.type,
        channel: NotificationChannel.EMAIL,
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

  // ==================== EMAIL QUEUE WORKER ====================

  /**
   * Worker pour envoyer les notifications en attente
   */
  async processEmailQueue(): Promise<void> {
    this.logger.log('Processing email queue...');

    // Vérifier rate limiting
    const hourAgo = new Date();
    hourAgo.setHours(hourAgo.getHours() - 1);

    const sentLastHour = await this.prisma.notification.count({
      where: {
        status: NotificationStatus.SENT,
        sentAt: {
          gte: hourAgo,
        },
      },
    });

    if (sentLastHour >= this.RATE_LIMIT_PER_HOUR) {
      this.logger.warn(
        `Rate limit reached: ${sentLastHour} emails sent in last hour`,
      );
      return;
    }

    // Récupérer les notifications en attente avec retry
    const notifications = await this.prisma.notification.findMany({
      where: {
        status: NotificationStatus.PENDING,
        channel: NotificationChannel.EMAIL,
        OR: [
          { retryCount: 0 },
          {
            retryCount: { lt: this.MAX_RETRIES },
            lastRetryAt: {
              lte: new Date(Date.now() - Math.pow(2, 3) * 60000),
            },
          },
        ],
      },
      take: this.BATCH_SIZE,
      orderBy: { createdAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (notifications.length === 0) {
      this.logger.log('No pending notifications to process');
      return;
    }

    this.logger.log(`Processing ${notifications.length} notifications`);

    for (const notification of notifications) {
      await this.sendNotificationEmail(notification);
    }
  }

  /**
   * Envoyer une notification par email
   */
  private async sendNotificationEmail(
    notification: NotificationWithUser,
  ): Promise<void> {
    try {
      const template = this.getEmailTemplate(notification.type, notification);

      await this.mail.sendEmail({
        to: notification.user.email,
        subject: template.subject,
        html: template.html,
      });

      // Marquer comme envoyé
      await this.prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: NotificationStatus.SENT,
          sentAt: new Date(),
        },
      });

      this.logger.log(
        `Email sent successfully for notification ${notification.id}`,
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to send email for notification ${notification.id}: ${errorMessage}`,
      );

      // Incrémenter retry count et mettre à jour
      const newRetryCount: number = notification.retryCount ?? 0 + 1;
      const shouldRetry: boolean = newRetryCount < this.MAX_RETRIES;
      const newStatus: NotificationStatus = shouldRetry
        ? NotificationStatus.PENDING
        : NotificationStatus.FAILED;

      await this.prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: newStatus,
          retryCount: newRetryCount,
          lastRetryAt: new Date(),
        },
      });

      if (!shouldRetry) {
        this.logger.error(
          `Max retries reached for notification ${notification.id}`,
        );
      }
    }
  }

  /**
   * Obtenir le template email selon le type de notification
   */
  private getEmailTemplate(
    type: NotificationType,
    notification: NotificationWithUser,
  ): EmailTemplateResult {
    // Créer les données typées selon le type de notification
    let templateData:
      | OrderTemplateData
      | StockAlertTemplateData
      | SystemTemplateData;
    let templateFunction: (data: any) => string;

    switch (type) {
      case NotificationType.ORDER_STATUS:
        templateData = {
          userName:
            `${notification.user.firstName} ${notification.user.lastName}`.trim(),
          orderNumber: notification.resourceId,
          status: notification.title,
          message: notification.message,
        } as OrderTemplateData;
        templateFunction = orderStatusTemplate;
        return {
          subject: `Votre commande #${notification.resourceId} est ${notification.title}`,
          html: templateFunction(templateData),
        };

      case NotificationType.DELIVERY:
        templateData = {
          userName:
            `${notification.user.firstName} ${notification.user.lastName}`.trim(),
          orderNumber: notification.resourceId,
          status: 'En livraison',
          message: notification.message,
        } as OrderTemplateData;
        templateFunction = deliveryTemplate;
        return {
          subject: 'Votre colis est en route !',
          html: templateFunction(templateData),
        };

      case NotificationType.STOCK_ALERT:
        templateData = {
          userName:
            `${notification.user.firstName} ${notification.user.lastName}`.trim(),
          productName: 'Produit', // À adapter avec les données réelles
          currentStock: 5, // À adapter avec les données réelles
          threshold: 10, // À adapter avec les données réelles
          message: notification.message,
        };
        templateFunction = stockAlertTemplate;
        return {
          subject: 'Alerte stock - Action requise',
          html: templateFunction(templateData),
        };

      case NotificationType.SYSTEM:
        templateData = {
          userName:
            `${notification.user.firstName} ${notification.user.lastName}`.trim(),
          title: notification.title,
          message: notification.message,
        };
        templateFunction = systemTemplate;
        return {
          subject: notification.title,
          html: templateFunction(templateData),
        };

      default:
        templateData = {
          userName:
            `${notification.user.firstName} ${notification.user.lastName}`.trim(),
          title: notification.title,
          message: notification.message,
        };
        templateFunction = systemTemplate;
        return {
          subject: notification.title,
          html: templateFunction(templateData),
        };
    }
  }

  // ==================== TRIGGERS AUTOMATIQUES ====================

  /**
   * Créer une notification de changement de statut de commande
   */
  async createOrderStatusNotification(
    userId: string,
    orderId: string,
    status: string,
    message?: string,
  ): Promise<Notification> {
    return this.prisma.notification.create({
      data: {
        userId,
        title: status,
        message: message || `Votre commande #${orderId} est ${status}`,
        type: NotificationType.ORDER_STATUS,
        channel: NotificationChannel.EMAIL,
        resourceType: 'ORDER',
        resourceId: orderId,
        status: NotificationStatus.PENDING,
      },
    });
  }

  /**
   * Créer une notification de livraison
   */
  async createDeliveryNotification(
    userId: string,
    orderId: string,
    message?: string,
  ): Promise<Notification> {
    return this.prisma.notification.create({
      data: {
        userId,
        title: 'En livraison',
        message: message || `Votre commande #${orderId} est en route`,
        type: NotificationType.DELIVERY,
        channel: NotificationChannel.EMAIL,
        resourceType: 'ORDER',
        resourceId: orderId,
        status: NotificationStatus.PENDING,
      },
    });
  }

  /**
   * Créer une notification d'alerte stock
   */
  async createStockAlertNotification(
    userId: string,
    productId: string,
    productName: string,
    currentStock: number,
    threshold: number,
  ): Promise<Notification> {
    return this.prisma.notification.create({
      data: {
        userId,
        title: 'Stock bas',
        message: `Stock bas pour ${productName} (plus que ${currentStock} unités, seuil: ${threshold})`,
        type: NotificationType.STOCK_ALERT,
        channel: NotificationChannel.EMAIL,
        resourceType: 'PRODUCT',
        resourceId: productId,
        status: NotificationStatus.PENDING,
      },
    });
  }

  /**
   * Créer une notification système
   */
  async createSystemNotification(
    userId: string,
    title: string,
    message: string,
    resourceType?: string,
    resourceId?: string,
  ): Promise<Notification> {
    return this.prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type: NotificationType.SYSTEM,
        channel: NotificationChannel.EMAIL,
        resourceType,
        resourceId,
        status: NotificationStatus.PENDING,
      },
    });
  }
}
