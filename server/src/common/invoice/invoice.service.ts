import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CloudinaryService } from '@/common/cloudinary/cloudinary.service';
import { UserRole } from '@prisma/client';
import * as puppeteer from 'puppeteer';
import { generateInvoiceHTML } from '../templates';

@Injectable()
export class InvoiceService {
  constructor(
    private prisma: PrismaService,
    private cloudinary: CloudinaryService,
  ) {}

  async generateInvoice(
    orderId: string,
    userId: string,
  ): Promise<{ url: string; version: number }> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: { select: { reference: true } } } },
        client: { select: { email: true, firstName: true, lastName: true } },
      },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');

    const currentVersion = order.invoiceVersion || 1;
    const newVersion = order.invoiceUrl ? currentVersion + 1 : 1;

    const invoiceData = {
      orderNumber: order.orderNumber,
      clientName: `${order.client.firstName} ${order.client.lastName}`,
      clientEmail: order.client.email,
      createdAt: order.createdAt,
      totalAmount: order.totalAmount,
      items: order.items.map((item) => ({
        productName: item.productName,
        companyName: item.companyName,
        reference: (item.product as { reference: string })?.reference,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    };

    const html = generateInvoiceHTML(invoiceData);
    const pdfBuffer = await this.generatePDF(html);

    const uploadResult = await this.cloudinary.uploadBuffer(pdfBuffer, {
      subFolder: 'invoices',
      publicId: `facture-${order.orderNumber}-v${newVersion}`,
      resourceType: 'raw',
    });

    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        invoiceUrl: uploadResult.url,
        invoicePublicId: uploadResult.publicId,
        invoiceVersion: newVersion,
        invoiceGeneratedAt: new Date(),
      },
    });

    await this.prisma.invoiceHistory.create({
      data: {
        orderId,
        url: uploadResult.url,
        publicId: uploadResult.publicId,
        version: newVersion,
        generatedBy: userId,
        reason: order.invoiceUrl ? 'regeneration' : 'auto_after_payment',
      },
    });

    return { url: uploadResult.url, version: newVersion };
  }

  private async generatePDF(html: string): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox'],
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      const pdf = await page.pdf({ format: 'A4', printBackground: true });
      return Buffer.from(pdf);
    } finally {
      await browser.close();
    }
  }

  async downloadInvoice(
    orderId: string,
    user: { id: string; role: UserRole },
  ): Promise<{ buffer: Buffer; filename: string }> {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        ...(user.role === UserRole.CLIENT ? { clientId: user.id } : {}),
      },
      select: { orderNumber: true, invoicePublicId: true },
    });

    if (!order) throw new NotFoundException('Commande non trouvée');
    if (!order.invoicePublicId)
      throw new NotFoundException('Facture non générée');
    if (user.role === UserRole.MANAGER)
      throw new ForbiddenException('Accès refusé');

    const buffer = await this.cloudinary.downloadFile(order.invoicePublicId);
    return { buffer, filename: `facture-${order.orderNumber}.pdf` };
  }

  async hasInvoice(orderId: string, userId: string): Promise<boolean> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, clientId: userId, invoiceUrl: { not: null } },
      select: { invoiceUrl: true },
    });
    return !!order?.invoiceUrl;
  }

  async deleteInvoice(orderId: string, userRole: UserRole): Promise<void> {
    if (userRole !== UserRole.ADMIN)
      throw new ForbiddenException('Admin uniquement');
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { invoicePublicId: true, orderNumber: true },
    });
    if (!order?.invoicePublicId)
      throw new NotFoundException('Aucune facture trouvée');
    await this.cloudinary.deleteFile(order.invoicePublicId);
    await this.prisma.order.update({
      where: { id: orderId },
      data: { invoiceUrl: null, invoicePublicId: null },
    });
  }
}
