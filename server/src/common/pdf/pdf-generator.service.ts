import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as puppeteer from 'puppeteer';
import { PdfStorageService } from './pdf-storage.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { ConfigService } from '@nestjs/config';
import {
  InvoiceTemplateData,
  ReceiptTemplateData,
  RefundTemplateData,
  invoiceTemplate,
  receiptTemplate,
  refundTemplate,
} from '../../mail/templates/payment';

@Injectable()
export class PdfGeneratorService {
  private readonly logger = new Logger(PdfGeneratorService.name);

  constructor(
    private readonly pdfStorageService: PdfStorageService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly configService: ConfigService,
  ) {}

  async generatePDFFromHTML(
    htmlContent: string,
    filename: string,
    options?: {
      format?: 'A4' | 'A3' | 'Letter';
      landscape?: boolean;
      printBackground?: boolean;
      margin?: {
        top?: string;
        right?: string;
        bottom?: string;
        left?: string;
      };
      metadata?: Record<string, unknown>;
      storageMode?: 'files' | 'database' | 'hybrid';
      type?: 'invoice' | 'receipt' | 'refund' | 'report';
      referenceId?: string;
    },
  ): Promise<{
    filePath?: string;
    id?: string;
    size: number;
    storageMode: string;
  }> {
    let browser: puppeteer.Browser | null = null;
    let page: puppeteer.Page | null = null;

    try {
      // Lancer Puppeteer avec support UTF-8
      browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
          '--font-render-hinting=none',
          '--disable-features=VizDisplayCompositor',
        ],
      });

      page = await browser.newPage();

      // Configurer l'encoding UTF-8 et le viewport
      await page.setViewport({
        width: 1200,
        height: 800,
        deviceScaleFactor: 1,
      });

      // Définir le contenu HTML avec encoding UTF-8
      await page.setContent(htmlContent, {
        waitUntil: ['networkidle0', 'domcontentloaded'],
        timeout: 30000,
      });

      // S'assurer que l'encoding UTF-8 est correctement configuré
      await page.addStyleTag({
        content: `
          @charset "UTF-8";
          * {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          }
          body {
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
        `,
      });

      // Options de génération PDF avec support UTF-8
      const pdfOptions: puppeteer.PDFOptions = {
        format: options?.format || 'A4',
        landscape: options?.landscape || false,
        printBackground: options?.printBackground !== false,
        margin: options?.margin || {
          top: '20mm',
          right: '20mm',
          bottom: '20mm',
          left: '20mm',
        },
        preferCSSPageSize: true,
        // Ajouter les métadonnées pour l'encoding
        displayHeaderFooter: false,
        headerTemplate: `
          <div style="font-size:10px; width:100%; text-align:center; color:#666;">
            Généré par LogiTrack - ${new Date().toLocaleDateString('fr-FR')}
          </div>
        `,
        footerTemplate: `
          <div style="font-size:10px; width:100%; text-align:center; color:#666;">
            Page <span class="pageNumber"></span> sur <span class="totalPages"></span>
          </div>
        `,
      };

      // Générer le PDF
      const pdfBuffer = await page.pdf(pdfOptions);

      // Stocker le PDF selon le mode choisi
      const storageMode = options?.storageMode || 'files';

      if (storageMode === 'database' || storageMode === 'hybrid') {
        // Stockage Cloudinary avec dossier 'documents'
        const uploadResult = await this.pdfStorageService.savePDF(
          filename,
          Buffer.from(pdfBuffer),
          'misc',
          options?.metadata as Prisma.InputJsonValue,
        );

        this.logger.log(`PDF stocké sur Cloudinary: ${filename}`);
        return {
          id: uploadResult.id,
          filePath: uploadResult.url,
          size: uploadResult.size,
          storageMode: 'cloudinary',
        };
      } else {
        // Stockage fichiers (mode par défaut) → Cloudinary
        const uploadResult = await this.pdfStorageService.savePDF(
          filename,
          Buffer.from(pdfBuffer),
          'misc',
          options?.metadata as Prisma.InputJsonValue,
        );

        this.logger.log(`PDF stocké sur Cloudinary: ${filename}`);
        return {
          id: uploadResult.id,
          filePath: uploadResult.url,
          size: uploadResult.size,
          storageMode: 'cloudinary',
        };
      }
    } catch (error) {
      this.logger.error(`Erreur génération PDF: ${(error as Error).message}`);
      throw error;
    } finally {
      // Nettoyer les ressources
      try {
        if (page) {
          await page.close();
        }
        if (browser) {
          await browser.close();
        }
      } catch (error) {
        this.logger.error(
          `Erreur nettoyage Puppeteer: ${(error as Error).message}`,
        );
      }
    }
  }

  async generateInvoicePDF(
    invoiceData: Record<string, unknown>,
    filename?: string,
    options?: {
      storageMode?: 'files' | 'database' | 'hybrid';
    },
  ): Promise<{
    filePath?: string;
    id?: string;
    size: number;
    storageMode: string;
  }> {
    const htmlContent = invoiceTemplate(
      invoiceData as unknown as InvoiceTemplateData,
    );
    const finalFilename =
      filename || `invoice_${String(invoiceData.invoiceId)}_${Date.now()}.pdf`;

    return this.generatePDFFromHTML(htmlContent, finalFilename, {
      format: 'A4',
      landscape: false,
      printBackground: true,
      storageMode: options?.storageMode,
      type: 'invoice',
      referenceId: invoiceData.invoiceId as string,
      metadata: {
        type: 'invoice',
        invoiceId: invoiceData.invoiceId,
        invoiceNumber: invoiceData.invoiceNumber,
        clientEmail: invoiceData.clientEmail as string,
        amount: invoiceData.total,
        currency: 'MAD',
        generatedAt: new Date().toISOString(),
        encoding: 'UTF-8',
      },
    });
  }

  async generateReceiptPDF(
    receiptData: Record<string, unknown>,
    filename?: string,
    options?: {
      storageMode?: 'files' | 'database' | 'hybrid';
    },
  ): Promise<{
    filePath?: string;
    id?: string;
    size: number;
    storageMode: string;
  }> {
    const htmlContent = receiptTemplate(
      receiptData as unknown as ReceiptTemplateData,
    );
    const finalFilename =
      filename ||
      `receipt_${String(receiptData.receiptNumber)}_${Date.now()}.pdf`;

    return this.generatePDFFromHTML(htmlContent, finalFilename, {
      format: 'A4',
      landscape: false,
      printBackground: true,
      storageMode: options?.storageMode,
      type: 'receipt',
      referenceId: receiptData.receiptNumber as string,
      metadata: {
        type: 'receipt',
        receiptNumber: receiptData.receiptNumber,
        transactionId: receiptData.transactionId,
        clientEmail: receiptData.clientEmail as string,
        amount: receiptData.amount,
        currency: receiptData.currency,
        generatedAt: new Date().toISOString(),
        encoding: 'UTF-8',
      },
    });
  }

  async generateRefundPDF(
    refundData: Record<string, unknown>,
    filename?: string,
    options?: {
      storageMode?: 'files' | 'database' | 'hybrid';
    },
  ): Promise<{
    filePath?: string;
    id?: string;
    size: number;
    storageMode: string;
  }> {
    const htmlContent = refundTemplate(
      refundData as unknown as RefundTemplateData,
    );
    const finalFilename =
      filename || `refund_${String(refundData.refundId)}_${Date.now()}.pdf`;

    return this.generatePDFFromHTML(htmlContent, finalFilename, {
      format: 'A4',
      landscape: false,
      printBackground: true,
      storageMode: options?.storageMode,
      type: 'refund',
      referenceId: refundData.refundId as string,
      metadata: {
        type: 'refund',
        refundId: refundData.refundId as string,
        originalTransactionId: refundData.originalTransactionId as string,
        clientEmail: refundData.clientEmail as string,
        amount: refundData.amount,
        currency: refundData.currency,
        generatedAt: new Date().toISOString(),
        encoding: 'UTF-8',
      },
    });
  }

  async getPDFUrl(filename: string): Promise<string> {
    // Rechercher le PDF par nom de fichier
    const pdf = await this.pdfStorageService.findByFilename(filename);

    if (!pdf) {
      throw new Error(`PDF non trouvé: ${filename}`);
    }

    // Si on a déjà l'URL Cloudinary, la retourner directement
    if (pdf.url) {
      return pdf.url;
    }

    // Essayer de générer une URL Cloudinary si publicId existe
    if (pdf.publicId) {
      try {
        const exists = await this.cloudinaryService.fileExists(pdf.publicId);

        if (exists) {
          const cloudinaryUrl = this.cloudinaryService.getFileUrl(
            pdf.publicId,
            {
              width: 800,
              height: 1000,
              crop: 'fit',
            },
          );

          this.logger.log(`URL Cloudinary générée: ${cloudinaryUrl}`);
          return cloudinaryUrl;
        }
      } catch (error) {
        this.logger.warn(
          `Impossible de générer l'URL Cloudinary: ${(error as Error).message}`,
        );
      }
    }

    throw new Error(`URL non disponible pour le PDF: ${filename}`);
  }

  async deletePDF(filename: string): Promise<boolean> {
    const pdf = await this.pdfStorageService.findByFilename(filename);
    if (!pdf) {
      return false;
    }
    return this.pdfStorageService.deletePDF(pdf.id);
  }

  async getPDFMetadata(
    filename: string,
  ): Promise<Record<string, unknown> | null> {
    const pdf = await this.pdfStorageService.findByFilename(filename);
    if (!pdf) {
      return null;
    }
    return this.pdfStorageService.getPDFMetadata(pdf.id) as Promise<Record<
      string,
      unknown
    > | null>;
  }

  async listPDFs(): Promise<
    Array<{
      filename: string;
      size: number;
      createdAt: Date;
      metadata?: unknown;
    }>
  > {
    const pdfs = await this.pdfStorageService.listPDFs();
    return pdfs.map((pdf) => ({
      filename: pdf.filename,
      size: pdf.size,
      createdAt: pdf.createdAt,
      metadata: pdf.metadata,
    }));
  }
}
