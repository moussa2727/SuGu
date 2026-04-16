import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentStatus } from '@prisma/client';
import { QueueService } from '../queue/queue.service';
import { RedisService } from '../cache/redis.service';

// Import all templates
import {
  welcomeTemplate,
  resetPasswordTemplate,
  passwordChangedTemplate,
} from './templates/auth';

import {
  contactConfirmationTemplate,
  contactNotificationTemplate,
  contactReplyTemplate,
} from './templates/contact';

import {
  refundNotificationTemplate,
  paymentConfirmationTemplate,
  invoicePaidTemplate,
  paymentReceiptTemplate,
  invoiceTemplate,
  invoiceReadyTemplate,
} from './templates/payment';

import { EmailData } from '../interfaces';
import { adminAlertTemplate } from './templates/admin/alert.template';
import {
  failedJobsAlertTemplate,
  FailedJobsAlertData,
} from './templates/admin/failed-jobs.template';
import { profileUpdatedTemplate } from './templates/user';
import { dashboardTemplate } from './templates/analytics';
import { reviewTemplate } from './templates/reviews';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly frontendUrl: string;
  private readonly companyName: string;
  private readonly companyEmail: string;

  constructor(
    private configService: ConfigService,
    private queueService: QueueService,
    private redisService: RedisService,
  ) {
    this.frontendUrl = this.configService.get<string>('FRONTEND_URL')!;
    this.companyName = this.configService.get<string>('COMPANY_NAME')!;
    this.companyEmail = this.configService.get<string>('EMAIL_USER')!;
  }

  public async sendEmail(data: EmailData): Promise<void> {
    // Rate limiting par email pour éviter le spam
    const rateLimitKey = `email:rate:${data.to}`;
    const recentEmails =
      (await this.redisService.get<number>(rateLimitKey)) || 0;

    if (recentEmails >= 5) {
      // Max 5 emails par heure
      this.logger.warn(`Rate limit exceeded for ${data.to}`);
      return;
    }

    // Incrémenter le compteur
    await this.redisService.set(rateLimitKey, recentEmails + 1, 3600);

    await this.queueService.addEmailJob({
      to: data.to,
      subject: data.subject,
      html: data.html,
      priority: data.priority || 'normal',
    });
  }

  // ==================== AUTH EMAILS ====================

  async sendWelcomeEmail(to: string, firstName: string): Promise<void> {
    const html = welcomeTemplate({
      firstName,
      dashboardUrl: `${this.frontendUrl}`,
    });

    await this.sendEmail({
      to,
      subject: `Bienvenue chez ${this.companyName}`,
      html,
      priority: 'high',
    });
  }

  async sendResetPasswordEmail(
    to: string,
    firstName: string,
    resetLink: string,
  ): Promise<void> {
    const html = resetPasswordTemplate({
      firstName,
      resetLink,
    });

    await this.sendEmail({
      to,
      subject: `Réinitialisation de votre mot de passe - ${this.companyName}`,
      html,
      priority: 'high',
    });
  }

  async sendPasswordChangedEmail(to: string, firstName: string): Promise<void> {
    const html = passwordChangedTemplate({ firstName });

    await this.sendEmail({
      to,
      subject: `Votre mot de passe a été modifié - ${this.companyName}`,
      html,
      priority: 'normal',
    });
  }

  // ==================== CONTACT EMAILS ====================

  async sendContactConfirmationEmail(
    to: string,
    firstName: string,
    lastName: string,
    message: string,
  ): Promise<void> {
    const html = contactConfirmationTemplate({
      firstName,
      lastName,
      message,
    });

    await this.sendEmail({
      to,
      subject: `Confirmation de réception de votre message - ${this.companyName}`,
      html,
      priority: 'normal',
    });
  }

  async sendContactNotificationEmail(
    to: string,
    contact: {
      firstName: string;
      lastName: string;
      email: string;
      message: string;
      createdAt: Date;
    },
  ): Promise<void> {
    const html = contactNotificationTemplate({
      ...contact,
      frontendUrl: `${this.frontendUrl}`,
    });

    await this.sendEmail({
      to,
      from: contact.email,
      fromName: `${contact.firstName} ${contact.lastName}`,
      subject: 'Nouveau message de contact',
      html,
      priority: 'high',
    });
  }

  async sendContactReplyEmail(
    to: string,
    firstName: string,
    lastName: string,
    response: string,
  ): Promise<void> {
    const html = contactReplyTemplate({
      firstName,
      lastName,
      response,
    });

    await this.sendEmail({
      to,
      subject: `Réponse à votre message - ${this.companyName}`,
      html,
      priority: 'normal',
    });
  }

  // ==================== USER EMAILS ====================

  async sendProfileUpdatedEmail(to: string, firstName: string): Promise<void> {
    const html = profileUpdatedTemplate({
      firstName,
      dashboardUrl: `${this.frontendUrl}`,
    });

    await this.sendEmail({
      to,
      subject: `Votre profil a été mis à jour - ${this.companyName}`,
      html,
      priority: 'normal',
    });
  }

  // ==================== PAYMENT EMAILS ====================

  async sendPaymentConfirmationEmail(
    to: string,
    data: {
      amount: number;
      currency: string;
      user: { firstName: string; email: string };
      paymentIntentId: string;
      metadata?: { deliveryId?: string; subscriptionId?: string };
    },
  ): Promise<void> {
    const html = paymentConfirmationTemplate(data);

    await this.sendEmail({
      to,
      subject: `Paiement confirmé - ${this.companyName}`,
      html,
      priority: 'high',
    });
  }

  async sendInvoicePaidEmail(
    to: string,
    data: {
      invoiceNumber: string;
      invoiceId: string;
      customerName: string;
      amount: number;
      currency: string;
      date: Date;
      pdfUrl?: string;
      company: {
        name: string;
        address: string;
        phone: string;
        email: string;
      };
    },
  ): Promise<void> {
    const html = invoicePaidTemplate(data);

    await this.sendEmail({
      to,
      subject: `Facture payée - ${data.invoiceNumber}`,
      html,
      priority: 'high',
    });
  }

  async sendPaymentReceiptEmail(
    to: string,
    data: {
      amount: number;
      currency: string;
      user: { firstName: string; email: string };
      paymentIntentId: string;
      company: {
        name: string;
        address: string;
        phone: string;
        email: string;
      };
    },
  ): Promise<void> {
    const html = paymentReceiptTemplate(data);

    await this.sendEmail({
      to,
      subject: `Reçu de paiement - ${data.paymentIntentId}`,
      html,
      priority: 'high',
    });
  }

  async sendInvoiceEmail(
    to: string,
    data: {
      invoiceId: string;
      invoiceNumber: string;
      date: Date;
      client: {
        name: string;
        email: string;
        address?: string;
        phone?: string;
      };
      company: {
        name: string;
        address: string;
        phone: string;
        email: string;
        siret?: string;
      };
      items: Array<{
        description: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        vat?: number;
      }>;
      subtotal: number;
      vatTotal: number;
      total: number;
      paymentStatus: PaymentStatus;
    },
  ): Promise<void> {
    const html = invoiceTemplate(data);

    await this.sendEmail({
      to,
      subject: `Facture - ${data.invoiceNumber}`,
      html,
      priority: 'normal',
    });
  }

  async sendInvoiceReadyEmail(
    to: string,
    data: {
      invoiceNumber: string;
      user: {
        firstName: string;
        email: string;
      };
      total: number;
      date: Date;
      company: {
        name: string;
        address: string;
        phone: string;
        email: string;
      };
    },
  ): Promise<void> {
    const html = invoiceReadyTemplate(data);

    await this.sendEmail({
      to,
      subject: `Facture prête - ${data.invoiceNumber}`,
      html,
      priority: 'normal',
    });
  }

  async sendRefundNotificationEmail(
    to: string,
    firstName: string,
    amount: number,
    refundId: string,
  ): Promise<void> {
    const html = refundNotificationTemplate({
      firstName,
      amount,
      currency: 'MAD',
      refundId,
      processedDate: new Date(),
      estimatedArrival: '3-5 jours ouvrables',
      dashboardUrl: `${this.frontendUrl}`,
    });

    await this.sendEmail({
      to,
      subject: `Remboursement traité - ${this.companyName}`,
      html,
      priority: 'high',
    });
  }

  async sendFailedJobsAlert(data: FailedJobsAlertData): Promise<void> {
    if (!this.companyEmail) {
      this.logger.warn(
        'COMPANY_EMAIL not configured, cannot send failed jobs alert',
      );
      return;
    }

    const html = failedJobsAlertTemplate(data);

    await this.sendEmail({
      to: this.companyEmail,
      subject: `[${this.companyName}] 🚨 Alerte: ${data.totalFailed} job(s) échoué(s) - ${data.date}`,
      html,
      priority: 'high',
    });

    this.logger.log(`📧 Alerte jobs échoués envoyée à ${this.companyEmail}`);
  }

  // ==================== ANALYTICS EMAILS ====================

  async sendDashboardReportEmail(
    to: string,
    data: {
      title: string;
      period: string;
      dateRange: { start: Date; end: Date };
      user: { name: string; email: string; role: string };
      company: { name: string; address: string; phone: string; email: string };
      metrics: {
        totalUsers: number;
        activeUsers: number;
        totalRevenue: number;
        totalOrders: number;
        totalDeliveries: number;
        completedDeliveries: number;
        averageDeliveryTime: number;
        revenueGrowth: number;
        userGrowth: number;
        topServices: Array<{ name: string; count: number; revenue: number }>;
        recentActivity: Array<{
          type: string;
          description: string;
          timestamp: Date;
          user: string;
        }>;
      };
      charts: {
        revenueChart: Array<{ date: string; revenue: number; orders: number }>;
        userGrowthChart: Array<{
          date: string;
          users: number;
          activeUsers: number;
        }>;
        deliveryPerformanceChart: Array<{
          date: string;
          averageTime: number;
          completedRate: number;
        }>;
      };
    },
  ): Promise<void> {
    const html = dashboardTemplate(data);

    await this.sendEmail({
      to,
      subject: `Rapport tableau de bord - ${data.title}`,
      html,
      priority: 'normal',
    });
  }

  // ==================== REVIEWS EMAILS ====================

  async sendReviewReportEmail(
    to: string,
    data: {
      title: string;
      period: string;
      dateRange: { start: Date; end: Date };
      user: { name: string; email: string; role: string };
      company: { name: string; address: string; phone: string; email: string };
      reviews: {
        totalReviews: number;
        averageRating: number;
        ratingDistribution: {
          5: number;
          4: number;
          3: number;
          2: number;
          1: number;
        };
        categories: Array<{
          name: string;
          averageRating: number;
          reviewCount: number;
        }>;
        recentReviews: Array<{
          id: string;
          customerName: string;
          rating: number;
          comment: string;
          date: Date;
          service: string;
          helpful: number;
          verified: boolean;
        }>;
        trends: {
          ratingTrend: 'up' | 'down' | 'stable';
          reviewVolumeTrend: 'up' | 'down' | 'stable';
          averageResponseTime: number;
        };
      };
      summary: {
        topRatedServices: Array<{
          service: string;
          rating: number;
          reviews: number;
        }>;
        improvements: string[];
        achievements: string[];
      };
    },
  ): Promise<void> {
    const html = reviewTemplate(data);

    await this.sendEmail({
      to,
      subject: `Rapport d'avis - ${data.title}`,
      html,
      priority: 'normal',
    });
  }

  async sendAdminAlert(
    title: string,
    message: string,
    level: 'info' | 'warning' | 'error' = 'info',
    metadata?: Record<string, unknown>,
    fromEmail?: string,
    fromName?: string,
  ): Promise<void> {
    if (!this.companyEmail) {
      this.logger.warn('COMPANY_EMAIL not configured, cannot send admin alert');
      return;
    }

    const html = adminAlertTemplate({
      title,
      message,
      level,
      timestamp: new Date(),
      source: `${this.companyName} Backend`,
      metadata,
    });

    await this.sendEmail({
      to: this.companyEmail,
      from: fromEmail,
      fromName: fromName || `Système ${this.companyName}`,
      subject: `[${this.companyName}] ${title}`,
      html,
      priority: 'high',
    });
  }
}
