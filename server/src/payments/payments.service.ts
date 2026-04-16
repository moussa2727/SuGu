import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Prisma, Payment, PaymentStatus } from '@prisma/client';
import { RedisService } from '../cache/redis.service';
import { QueueService } from '../queue/queue.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import {
  UpdatePaymentDto,
  UpdatePaymentStatusDto,
} from './dto/update-payment.dto';
import {
  PaymentResponseDto,
  PaymentListResponseDto,
} from './dto/payment-response.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Créer un paiement avec cache et queue
   */
  async create(createDto: CreatePaymentDto): Promise<PaymentResponseDto> {
    // Vérifier le cache pour la commande
    const orderCacheKey = `order:${createDto.orderId}`;
    let order = await this.redisService.get(orderCacheKey);

    if (!order) {
      order = await this.prisma.order.findUnique({
        where: { id: createDto.orderId },
      });
      if (order) {
        // Mettre en cache pour 10 minutes
        await this.redisService.set(orderCacheKey, order, 600);
      }
    }

    if (!order) {
      throw new NotFoundException('Commande non trouvée');
    }

    const payment = await this.prisma.payment.create({
      data: {
        orderId: createDto.orderId,
        amount: createDto.amount,
        currency: createDto.currency ?? 'MAD',
        method: createDto.method,
        provider: createDto.provider ?? null,
        status: createDto.status ?? PaymentStatus.PENDING,
        transactionRef: createDto.transactionRef ?? null,
        metadata: (createDto.metadata as Prisma.JsonValue) ?? Prisma.DbNull,
      },
    });

    // Mettre en queue le traitement du paiement
    await this.queueService.addCriticalJob(
      {
        type: 'PAYMENT_PROCESSING',
        paymentId: payment.id,
        orderId: createDto.orderId,
        amount: createDto.amount,
        method: createDto.method,
        provider: createDto.provider,
      },
      1,
    );

    // Invalider le cache de la commande
    await this.redisService.del(orderCacheKey);

    // Mettre en cache le paiement pour 5 minutes
    const paymentCacheKey = `payment:${payment.id}`;
    const response = this.mapToResponse(payment);
    await this.redisService.set(paymentCacheKey, response, 300);

    this.logger.log(`Paiement créé: ${payment.id}`);
    return response;
  }

  /**
   * Liste des paiements avec pagination
   */
  async findAll(params: {
    page?: number;
    limit?: number;
    orderId?: string;
    status?: PaymentStatus;
  }): Promise<PaymentListResponseDto> {
    const { page = 1, limit = 10, orderId, status } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.PaymentWhereInput = {};
    if (orderId) where.orderId = orderId;
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data: data.map((p) => this.mapToResponse(p)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Trouver un paiement par ID
   */
  async findOne(id: string): Promise<PaymentResponseDto> {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
    });

    if (!payment) {
      throw new NotFoundException('Paiement non trouvé');
    }

    return this.mapToResponse(payment);
  }

  /**
   * Mettre à jour un paiement
   */
  async update(
    id: string,
    updateDto: UpdatePaymentDto,
  ): Promise<PaymentResponseDto> {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
    });

    if (!payment) {
      throw new NotFoundException('Paiement non trouvé');
    }

    const data: Prisma.PaymentUpdateInput = {};
    if (updateDto.amount !== undefined) data.amount = updateDto.amount;
    if (updateDto.currency !== undefined) data.currency = updateDto.currency;
    if (updateDto.method !== undefined) data.method = updateDto.method;
    if (updateDto.provider !== undefined)
      data.provider = updateDto.provider ?? null;
    if (updateDto.transactionRef !== undefined)
      data.transactionRef = updateDto.transactionRef ?? null;
    if (updateDto.metadata !== undefined)
      data.metadata = (updateDto.metadata as Prisma.JsonValue) ?? Prisma.DbNull;

    const updated = await this.prisma.payment.update({
      where: { id },
      data,
    });

    this.logger.log(`Paiement mis à jour: ${id}`);
    return this.mapToResponse(updated);
  }

  /**
   * Mettre à jour le statut d'un paiement
   */
  async updateStatus(
    id: string,
    statusDto: UpdatePaymentStatusDto,
  ): Promise<PaymentResponseDto> {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
    });

    if (!payment) {
      throw new NotFoundException('Paiement non trouvé');
    }

    const data: Prisma.PaymentUpdateInput = {
      status: statusDto.status,
    };

    // Si le paiement est marqué comme payé, mettre à jour paidAt
    if (statusDto.status === PaymentStatus.PAID && !payment.paidAt) {
      data.paidAt = new Date();
    }

    const updated = await this.prisma.payment.update({
      where: { id },
      data,
    });

    // Si le paiement est marqué comme payé, envoyer un email de confirmation
    if (
      statusDto.status === PaymentStatus.PAID &&
      payment.status !== PaymentStatus.PAID
    ) {
      await this.sendPaymentConfirmationEmail(updated);
    }

    this.logger.log(`Statut paiement mis à jour: ${id} -> ${statusDto.status}`);
    return this.mapToResponse(updated);
  }

  /**
   * Supprimer un paiement
   */
  async remove(id: string): Promise<void> {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
    });

    if (!payment) {
      throw new NotFoundException('Paiement non trouvé');
    }

    // Ne pas supprimer les paiements déjà effectués
    if (payment.status === PaymentStatus.PAID) {
      throw new BadRequestException(
        'Impossible de supprimer un paiement déjà effectué',
      );
    }

    await this.prisma.payment.delete({
      where: { id },
    });

    this.logger.log(`Paiement supprimé: ${id}`);
  }

  /**
   * Envoyer un email de confirmation de paiement
   */
  private async sendPaymentConfirmationEmail(payment: Payment): Promise<void> {
    try {
      // Récupérer les informations de la commande et du client
      const order = await this.prisma.order.findUnique({
        where: { id: payment.orderId },
        include: {
          client: {
            select: {
              firstName: true,
              email: true,
            },
          },
        },
      });

      if (!order || !order.client) {
        this.logger.warn(
          `Impossible d'envoyer l'email de confirmation: commande ou client non trouvé pour le paiement ${payment.id}`,
        );
        return;
      }

      await this.mailService.sendPaymentConfirmationEmail(order.client.email, {
        amount: payment.amount,
        currency: payment.currency,
        user: {
          firstName: order.client.firstName,
          email: order.client.email,
        },
        paymentIntentId: payment.transactionRef || payment.id,
        metadata: payment.metadata as
          | { deliveryId?: string; subscriptionId?: string }
          | undefined,
      });

      this.logger.log(`Email de confirmation envoyé à ${order.client.email}`);
    } catch (error) {
      this.logger.error(
        `Erreur lors de l'envoi de l'email de confirmation pour le paiement ${payment.id}:`,
        error,
      );
    }
  }

  /**
   * Mapper Payment vers PaymentResponseDto
   */
  private mapToResponse(payment: Payment): PaymentResponseDto {
    return {
      id: payment.id,
      orderId: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.method,
      provider: payment.provider ?? undefined,
      status: payment.status,
      transactionRef: payment.transactionRef ?? undefined,
      paidAt: payment.paidAt ?? undefined,
      createdAt: payment.createdAt,
    };
  }
}
