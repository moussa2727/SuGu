import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from '../../mail/mail.service';
import { PdfGeneratorService } from '../../common/pdf/pdf-generator.service';
import { CloudinaryService } from '../../common/cloudinary/cloudinary.service';

// Interfaces for type safety
interface PaymentTransactionWithUser {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  status: string;
  stripePaymentIntentId: string;
  metadata: Record<string, unknown>;
  deliveryId: string | null;
  createdAt: Date;
  user: {
    email: string;
    firstName: string | null;
    lastName: string | null;
    phone: string | null;
  };
}

// Extended Prisma types
type ExtendedPrisma = PrismaService & {
  paymentTransaction: {
    findFirst: (args: {
      where: { stripePaymentIntentId: string };
      include: { user: boolean };
    }) => Promise<PaymentTransactionWithUser | null>;
    update: (args: {
      where: { id: string };
      data: { metadata: Record<string, unknown> };
    }) => Promise<{ id: string; metadata: Record<string, unknown> }>;
  };
};

const getExtendedPrisma = (prisma: PrismaService): ExtendedPrisma =>
  prisma as ExtendedPrisma;

// Job data interface
interface ReceiptJobData {
  paymentIntentId: string;
  amount: number;
  currency: string;
}

@Processor('generate-receipt')
export class ReceiptProcessor {
  private readonly logger = new Logger(ReceiptProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly pdfGeneratorService: PdfGeneratorService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Process('generate-receipt')
  async generateReceipt(
    job: Job<ReceiptJobData>,
  ): Promise<{ success: boolean; receiptUrl?: string; error?: string }> {
    const { paymentIntentId, amount, currency } = job.data;

    this.logger.log(`Génération reçu pour paiement: ${paymentIntentId}`);

    try {
      const extendedPrisma = getExtendedPrisma(this.prisma);

      // 1. Récupérer la transaction

      const transaction = await extendedPrisma.paymentTransaction.findFirst({
        where: { stripePaymentIntentId: paymentIntentId },
        include: { user: true },
      });

      if (!transaction) {
        throw new Error(
          `Transaction non trouvée pour le paiement ${paymentIntentId}`,
        );
      }

      // 2. Générer le PDF du reçu
      const receiptNumber = `RCP-${Date.now()}-${paymentIntentId.slice(-8)}`;
      this.logger.log(`Numéro de reçu: ${receiptNumber}`);

      const pdfFileResult = await this.pdfGeneratorService.generateReceiptPDF(
        {
          receiptNumber,
          dateEmission: new Date(),

          clientFirstName: transaction.user.firstName,
          clientLastName: transaction.user.lastName,
          clientEmail: transaction.user.email,
          clientPhone: transaction.user.phone,
          montant: amount,
          devise: currency,
          transactionDatePaiement: new Date(),
          details: {
            description: `Paiement pour la livraison #${transaction.deliveryId ?? 'N/A'}`,
          },
        },
        undefined,
        { storageMode: 'files' },
      );

      // Lire le fichier PDF généré pour obtenir le Buffer
      const fs = await import('fs/promises');
      const pdfBuffer = await fs.readFile(pdfFileResult.filePath ?? '');

      // 3. Sauvegarder le PDF sur Cloudinary
      const fileName = `receipt_${paymentIntentId}_${Date.now()}.pdf`;
      const file: Express.Multer.File = {
        fieldname: 'file',
        originalname: fileName,
        encoding: 'base64',
        mimetype: 'application/pdf',
        size: pdfBuffer.length,
        buffer: pdfBuffer,
        stream: null as unknown as import('stream').Readable,
        destination: '',
        filename: fileName,
        path: '',
      };

      const cloudinaryResult = await this.cloudinaryService.uploadFile(file, {
        folder: 'receipts',
        transformations: [{ quality: 'auto' }, { fetch_format: 'auto' }],
      });

      // 4. Mettre à jour la transaction avec l'URL du reçu

      await extendedPrisma.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          metadata: {
            ...transaction.metadata,
            receiptPdfUrl: cloudinaryResult.url,
            receiptGeneratedAt: new Date().toISOString(),
          },
        },
      });

      // 5. Envoyer l'email avec le reçu
      await this.mailService.sendEmail({
        to: transaction.user.email,
        subject: `Votre reçu de paiement - ${receiptNumber}`,
        html: `
          <h2>Reçu de paiement</h2>
          <p>Merci pour votre paiement!</p>
          <p>Numéro de reçu: ${receiptNumber}</p>
          <p>Montant: ${amount} ${currency}</p>
          <p>Votre reçu est disponible ici: ${cloudinaryResult.url}</p>
        `,
        priority: 'normal',
      });

      this.logger.log(`Reçu généré et envoyé: ${cloudinaryResult.url}`);

      return {
        success: true,
        receiptUrl: cloudinaryResult.url,
      };
    } catch (error) {
      this.logger.error(`Erreur génération reçu: ${(error as Error).message}`);
      throw error;
    }
  }
}
