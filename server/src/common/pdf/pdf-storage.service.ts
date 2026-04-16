import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '@prisma/client';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { Readable } from 'stream';

// Interface pour le modèle PDF
interface PdfRecord {
  id: string;
  filename: string;
  filePath: string;
  publicId: string;
  folder: string;
  size: number;
  metadata: Prisma.InputJsonValue;
  createdAt: Date;
}

// Type étendu pour inclure le modèle PDF
type PrismaWithPdf = PrismaService & {
  pdf: {
    create: (args: { data: unknown }) => Promise<PdfRecord>;
    findUnique: (args: {
      where: { id: string };
      select?: unknown;
    }) => Promise<PdfRecord | null>;
    findFirst: (args: {
      where: unknown;
      orderBy?: unknown;
    }) => Promise<PdfRecord | null>;
    findMany: (args: {
      where?: unknown;
      orderBy?: unknown;
      take?: number;
    }) => Promise<PdfRecord[]>;
    delete: (args: { where: { id: string } }) => Promise<PdfRecord>;
    update: (args: {
      where: { id: string };
      data: unknown;
    }) => Promise<PdfRecord>;
  };
};

export type PdfFolder =
  | 'invoices'
  | 'receipts'
  | 'contracts'
  | 'delivery-notes'
  | 'reports'
  | 'misc';

export interface PdfUploadResult {
  id: string;
  url: string;
  publicId: string;
  size: number;
  folder: PdfFolder;
}

@Injectable()
export class PdfStorageService {
  private readonly logger = new Logger(PdfStorageService.name);

  constructor(
    private readonly cloudinaryService: CloudinaryService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Sauvegarde un PDF sur Cloudinary avec organisation par dossier
   * @param filename - Nom du fichier
   * @param pdfBuffer - Contenu du PDF
   * @param folder - Dossier de destination (invoices, receipts, etc.)
   * @param metadata - Métadonnées associées
   */
  async savePDF(
    filename: string,
    pdfBuffer: Buffer,
    folder: PdfFolder = 'misc',
    metadata?: Prisma.InputJsonValue,
  ): Promise<PdfUploadResult> {
    try {
      const size = pdfBuffer.length;
      const uniqueFilename = this.generateUniqueFilename(filename);

      // Créer un faux fichier Multer pour Cloudinary
      const mockFile: Express.Multer.File = {
        fieldname: 'pdf',
        originalname: uniqueFilename,
        encoding: '7bit',
        mimetype: 'application/pdf',
        buffer: pdfBuffer,
        size: size,
        stream: Readable.from([pdfBuffer]) as unknown as Readable,
        destination: '',
        filename: uniqueFilename,
        path: '',
      };

      // Upload vers Cloudinary avec dossier spécifique
      const uploadResult = await this.cloudinaryService.uploadFile(mockFile, {
        folder: `pdfs/${folder}`,
      });

      // Sauvegarder en base de données avec URL Cloudinary
      const pdf = await (this.prisma as unknown as PrismaWithPdf).pdf.create({
        data: {
          filename: uniqueFilename,
          filePath: uploadResult.url, // URL Cloudinary
          publicId: uploadResult.publicId, // ID pour suppression
          folder: folder,
          size,
          metadata,
          storageMode: 'cloudinary',
          type: (metadata as Record<string, string>)?.type || 'document',
          referenceId: (metadata as Record<string, string>)?.referenceId,
        },
      });

      this.logger.log(
        `PDF uploadé sur Cloudinary [${folder}]: ${uniqueFilename} (${size} bytes)`,
      );

      return {
        id: (pdf as { id: string }).id,
        url: uploadResult.url,
        publicId: uploadResult.publicId,
        size,
        folder,
      };
    } catch (error) {
      this.logger.error(
        `Erreur upload PDF Cloudinary: ${(error as Error).message}`,
      );
      throw error;
    }
  }

  /**
   * Récupère l'URL d'un PDF depuis Cloudinary par ID
   */
  async getPDFUrl(id: string): Promise<string | null> {
    try {
      const pdf = await (
        this.prisma as unknown as PrismaWithPdf
      ).pdf.findUnique({
        where: { id },
      });

      if (!pdf || !(pdf as { filePath: string }).filePath) {
        return null;
      }

      return (pdf as { filePath: string }).filePath;
    } catch (error) {
      this.logger.error(
        `Erreur récupération URL PDF: ${(error as Error).message}`,
      );
      return null;
    }
  }

  /**
   * Trouve un PDF par son nom de fichier et retourne son ID et URL
   */
  async findByFilename(
    filename: string,
  ): Promise<{ id: string; url: string; publicId: string } | null> {
    try {
      const pdf = await (this.prisma as unknown as PrismaWithPdf).pdf.findFirst(
        {
          where: { filename },
          orderBy: { createdAt: 'desc' },
        },
      );

      if (!pdf || !(pdf as { filePath: string }).filePath) {
        return null;
      }

      return {
        id: pdf.id,
        url: pdf.filePath,
        publicId: pdf.publicId || '',
      };
    } catch (error) {
      this.logger.error(
        `Erreur recherche PDF par filename: ${(error as Error).message}`,
      );
      return null;
    }
  }

  /**
   * Supprime un PDF de Cloudinary et de la base de données
   */
  async deletePDF(id: string): Promise<boolean> {
    try {
      const pdf = await (
        this.prisma as unknown as PrismaWithPdf
      ).pdf.findUnique({
        where: { id },
      });

      if (!pdf) {
        this.logger.warn(`PDF non trouvé: ${id}`);
        return false;
      }

      // Supprimer de Cloudinary si publicId existe
      if (pdf.publicId) {
        await this.cloudinaryService.deleteFile(pdf.publicId);
      }

      // Supprimer de la base de données
      await (this.prisma as unknown as PrismaWithPdf).pdf.delete({
        where: { id },
      });

      this.logger.log(`PDF supprimé: ${pdf.filename}`);
      return true;
    } catch (error) {
      this.logger.error(`Erreur suppression PDF: ${(error as Error).message}`);
      return false;
    }
  }

  /**
   * Liste tous les PDFs avec filtres optionnels par dossier
   */
  async listPDFs(folder?: PdfFolder): Promise<
    Array<{
      id: string;
      filename: string;
      url: string;
      size: number;
      folder: string;
      createdAt: Date;
      metadata?: Prisma.InputJsonValue;
    }>
  > {
    try {
      const pdfs = await (this.prisma as unknown as PrismaWithPdf).pdf.findMany(
        {
          where: folder ? { folder } : {},
          orderBy: { createdAt: 'desc' },
        },
      );

      return pdfs.map((pdf) => ({
        id: pdf.id,
        filename: pdf.filename,
        url: pdf.filePath || '',
        size: pdf.size,
        folder: pdf.folder || 'misc',
        createdAt: pdf.createdAt,
        metadata: pdf.metadata,
      }));
    } catch (error) {
      this.logger.error(`Erreur liste PDFs: ${(error as Error).message}`);
      return [];
    }
  }

  /**
   * Récupère les métadonnées d'un PDF
   */
  async getPDFMetadata(id: string): Promise<Prisma.InputJsonValue | null> {
    try {
      const pdf = await (
        this.prisma as unknown as PrismaWithPdf
      ).pdf.findUnique({
        where: { id },
        select: { metadata: true },
      });

      return pdf?.metadata || null;
    } catch (error) {
      this.logger.error(
        `Erreur récupération métadonnées: ${(error as Error).message}`,
      );
      return null;
    }
  }

  /**
   * Met à jour les métadonnées d'un PDF
   */
  async updatePDFMetadata(
    id: string,
    metadata: Prisma.InputJsonValue,
  ): Promise<boolean> {
    try {
      await (this.prisma as unknown as PrismaWithPdf).pdf.update({
        where: { id },
        data: { metadata },
      });

      this.logger.log(`Métadonnées PDF mises à jour: ${id}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Erreur mise à jour métadonnées: ${(error as Error).message}`,
      );
      return false;
    }
  }

  /**
   * Génère un nom de fichier unique
   */
  private generateUniqueFilename(originalFilename: string): string {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 10000);
    const sanitized = originalFilename
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .substring(0, 50);
    return `${timestamp}-${random}-${sanitized}`;
  }
}
