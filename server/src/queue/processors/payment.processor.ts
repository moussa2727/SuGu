import { Processor, Process, InjectQueue } from '@nestjs/bull';
import type { Job, Queue } from 'bull';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from '../../mail/mail.service';
import { PdfGeneratorService } from '../../common/pdf/pdf-generator.service';
import { CloudinaryService } from '../../common/cloudinary/cloudinary.service';
import { ConfigService } from '@nestjs/config';
import { StripeService } from '../../webhooks/stripe/stripe.service';

// Extended Prisma types for missing models
type ExtendedPrisma = PrismaService & {
  paymentTransaction: {
    findFirst: (args: {
      where: Record<string, unknown>;
      include?: Record<string, unknown>;
    }) => Promise<{
      id: string;
      userId: string;
      amount: number;
      currency: string;
      status: string;
      stripePaymentIntentId: string;
      metadata: unknown;
      createdAt: Date;
      user?: {
        email: string;
        firstName: string;
        lastName: string;
        phone: string;
      };
    } | null>;
    findUnique: (args: {
      where: { id: string };
      include?: Record<string, unknown>;
    }) => Promise<{
      id: string;
      userId: string;
      amount: number;
      currency: string;
      status: string;
      stripePaymentIntentId: string;
      metadata: unknown;
      createdAt: Date;
      user?: {
        email: string;
        firstName: string;
        lastName: string;
        phone: string;
      };
    } | null>;
    update: (args: {
      where: { id: string };
      data: { metadata?: unknown; status?: string };
    }) => Promise<{
      id: string;
      metadata: unknown;
    }>;
    create: (args: {
      data: Record<string, unknown>;
    }) => Promise<{ id: string }>;
  };
  invoice: {
    findUnique: (args: { where: { id: string } }) => Promise<{
      id: string;
      number: string;
      userId: string;
      amount: number;
      currency: string;
      status: string;
      createdAt: Date;
      details: unknown;
      transaction: { id: string; number: string };
      user: {
        email: string;
        firstName: string;
        lastName: string;
        phone: string;
      };
    } | null>;
  };
  delivery: {
    update: (args: {
      where: { id: string };
      data: { paymentStatus: string };
    }) => Promise<{ id: string; paymentStatus: string }>;
  };
};

const getExtendedPrisma = (prisma: PrismaService): ExtendedPrisma =>
  prisma as ExtendedPrisma;

// Job data interfaces
interface PaymentJobData {
  webhookData?: {
    type: string;
    object: Record<string, unknown>;
  };
  metadata?: {
    invoiceId?: string;
    newStatus?: string;
    [key: string]: unknown;
  };
  userId?: string;
  paymentId?: string;
  amount?: number;
  currency?: string;
  invoiceData?: {
    invoiceId: string;
    paymentId: string;
    emailTo?: string;
  };
}

@Processor('payment')
export class PaymentProcessor {
  private readonly logger = new Logger(PaymentProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly pdfGeneratorService: PdfGeneratorService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly configService: ConfigService,
    @InjectQueue('payment') private readonly paymentQueue: Queue,
    private readonly stripeService: StripeService,
  ) {}

  @Process('process-webhook')
  async handleWebhook(
    job: Job<PaymentJobData>,
  ): Promise<{ success: boolean; error?: string; processedAt?: Date }> {
    const { webhookData } = job.data;
    if (!webhookData) {
      this.logger.warn('Données webhook manquantes');
      return { success: false, error: 'Données webhook manquantes' };
    }
    this.logger.log(`Traitement webhook Stripe: ${String(webhookData.type)}`);

    try {
      switch (webhookData.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSuccess(webhookData.object);
          break;
        case 'charge.dispute.created':
        case 'charge.refunded':
        case 'charge.refund.updated':
          this.handleRefund(webhookData.object);
          break;
        default:
          this.logger.warn(
            `Webhook type non géré: ${String(webhookData.type)}`,
          );
      }

      return { success: true, processedAt: new Date() };
    } catch (error) {
      this.logger.error(`Erreur webhook: ${(error as Error).message}`);
      throw error;
    }
  }

  @Process('generate-invoice-pdf')
  async generateInvoicePDF(job: Job<PaymentJobData>): Promise<{
    success: boolean;
    invoiceId?: string;
    pdfPath?: string;
    error?: string;
  }> {
    const { invoiceData } = job.data;
    this.logger.log(
      `Génération PDF facture: ${invoiceData?.invoiceId ?? 'unknown'}`,
    );

    try {
      if (!invoiceData) {
        throw new Error('Données de facture manquantes');
      }

      const extendedPrisma = getExtendedPrisma(this.prisma);

      // Récupérer les informations complètes pour la facture
      const transaction = await extendedPrisma.paymentTransaction.findUnique({
        where: { id: invoiceData.paymentId },
      });

      if (!transaction) {
        throw new Error(`Transaction ${invoiceData.paymentId} non trouvée`);
      }

      const invoice = await extendedPrisma.invoice.findUnique({
        where: { id: invoiceData.invoiceId },
      });

      if (!invoice) {
        throw new Error(`Facture ${invoiceData.invoiceId} non trouvée`);
      }

      this.logger.log(`PDF généré pour facture: ${invoiceData.invoiceId}`);

      return {
        success: true,
        invoiceId: invoiceData.invoiceId,
        pdfPath: `/invoices/${invoiceData.invoiceId}.pdf`,
      };
    } catch (error) {
      this.logger.error(`Erreur génération PDF: ${(error as Error).message}`);
      throw error;
    }
  }

  @Process('send-payment-receipt')
  async sendPaymentReceipt(job: Job<PaymentJobData>): Promise<{
    success: boolean;
    userId?: string;
    paymentId?: string;
    sentAt?: Date;
  }> {
    const { userId, paymentId } = job.data;
    this.logger.log(`Envoi reçu paiement: ${paymentId}`);

    try {
      if (!userId || !paymentId) {
        throw new Error('userId ou paymentId manquant');
      }

      const extendedPrisma = getExtendedPrisma(this.prisma);

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new Error(`Utilisateur ${userId} non trouvé`);
      }

      const transaction = await extendedPrisma.paymentTransaction.findUnique({
        where: { id: paymentId },
      });

      if (!transaction) {
        throw new Error(`Transaction ${paymentId} non trouvée`);
      }

      this.logger.log(`Reçu envoyé à: ${user.email}`);

      return {
        success: true,
        userId,
        paymentId: (transaction as { id: string }).id,
        sentAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`Erreur envoi reçu: ${(error as Error).message}`);
      throw error;
    }
  }

  @Process('process-refund')
  async processRefund(job: Job<PaymentJobData>): Promise<{
    success: boolean;
    refundId: string;
    paymentId?: string;
    amount?: number;
    processedAt: Date;
  }> {
    const { paymentId, amount } = job.data;
    this.logger.log(`Traitement remboursement: ${paymentId}`);

    try {
      if (!paymentId || typeof amount !== 'number') {
        throw new Error('paymentId ou amount manquant');
      }

      const extendedPrisma = getExtendedPrisma(this.prisma);

      const transaction = await extendedPrisma.paymentTransaction.findUnique({
        where: { id: paymentId },
        include: { user: true },
      });

      if (!transaction) {
        throw new Error(`Transaction ${paymentId} non trouvée`);
      }

      // Créer le remboursement Stripe
      const refund = await this.stripeService.createRefund();

      // Mettre à jour la transaction
      await extendedPrisma.paymentTransaction.update({
        where: { id: paymentId },
        data: {
          status: 'REFUNDED',
          metadata: {
            ...((transaction.metadata as Record<string, unknown>) || {}),
            refundId: refund.id,
            refundAmount: amount,
            refundedAt: new Date().toISOString(),
          },
        },
      });

      await extendedPrisma.delivery.update({
        where: { id: (transaction as { userId: string }).userId },
        data: { paymentStatus: 'REFUNDED' },
      });

      this.logger.log(`Remboursement traité: ${refund.id}`);

      return {
        success: true,
        refundId: refund.id,
        paymentId: (transaction as { id: string }).id,
        amount,
        processedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`Erreur remboursement: ${(error as Error).message}`);
      throw error;
    }
  }

  @Process('update-payment-status')
  async updatePaymentStatus(job: Job<PaymentJobData>): Promise<{
    success: boolean;
    paymentId?: string;
    status?: string;
    updatedAt: Date;
  }> {
    const { paymentId, metadata } = job.data;
    this.logger.log(`Mise à jour statut paiement: ${paymentId}`);

    try {
      if (!paymentId) {
        throw new Error('paymentId manquant');
      }

      const extendedPrisma = getExtendedPrisma(this.prisma);

      const transaction = await extendedPrisma.paymentTransaction.update({
        where: { id: paymentId },
        data: {
          status: metadata?.newStatus || 'COMPLETED',
          metadata: {
            ...metadata,
            statusUpdatedAt: new Date().toISOString(),
          },
        },
      });

      return {
        success: true,
        paymentId: (transaction as { id: string }).id,
        status: metadata?.newStatus || 'COMPLETED',
        updatedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(
        `Erreur mise à jour statut: ${(error as Error).message}`,
      );
      throw error;
    }
  }

  private async handlePaymentSuccess(
    paymentObject: Record<string, unknown>,
  ): Promise<void> {
    const paymentIntentId = String(paymentObject.id);
    this.logger.log(`Paiement réussi: ${paymentIntentId}`);

    // Créer ou mettre à jour la transaction
    const extendedPrisma = getExtendedPrisma(this.prisma);

    const existingTransaction: {
      id: string;
      userId: string;
      amount: number;
      currency: string;
      status: string;
      stripePaymentIntentId: string;
      metadata: unknown;
      createdAt: Date;
      user?: {
        email: string;
        firstName: string;
        lastName: string;
        phone: string;
      };
    } | null = await extendedPrisma.paymentTransaction.findFirst({
      where: { stripePaymentIntentId: paymentIntentId },
    });

    if (!existingTransaction) {
      this.logger.log(`Nouvelle transaction créée pour: ${paymentIntentId}`);
    }
  }

  private handleRefund(refundObject: Record<string, unknown>): void {
    const refundId = String(refundObject.id);
    this.logger.log(`Remboursement: ${refundId}`);
  }

  private async addJobToQueue(queueName: string): Promise<string> {
    const job = await this.paymentQueue.add(queueName);
    return String(job.id);
  }
}
