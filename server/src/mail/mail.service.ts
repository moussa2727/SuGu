import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailConfig } from '@/config/email.config';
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
import { profileUpdatedTemplate } from './templates/user';
import {
  stockAlertTemplate,
  StockAlertTemplateData,
  stockAlertSummaryTemplate,
  StockAlertSummaryTemplateData,
} from './templates/stock';
import {
  orderConfirmationTemplate,
  OrderConfirmationTemplateData,
  orderStatusTemplate,
  OrderStatusTemplateData,
  invoiceTemplate,
  InvoiceTemplateData,
} from './templates/orders';
import { adminAlertSimpleTemplate } from './templates/admin';
import { failedJobsSimpleTemplate } from './templates/admin';
import {
  commissionReminderTemplate,
  CommissionReminderTemplateData,
} from './templates/analytics';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly frontendUrl: string;
  private readonly companyName: string;
  private readonly companyEmail: string;

  constructor(
    private configService: ConfigService,
    private emailConfig: EmailConfig,
  ) {
    this.frontendUrl = this.configService.get<string>('FRONTEND_URL')!;
    this.companyName = this.configService.get<string>('COMPANY_NAME')!;
    this.companyEmail = this.emailConfig.getFromEmail();
  }

  private maskEmail(email: string): string {
    if (!email) return '***';
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 2) {
      return `${localPart.charAt(0)}***@${domain}`;
    }
    return `${localPart.substring(0, 2)}***${localPart.charAt(localPart.length - 1)}@${domain}`;
  }

  private maskString(str: string, maxLength: number = 30): string {
    if (!str) return '';
    if (str.length <= maxLength) return str;
    return `${str.substring(0, maxLength)}...`;
  }

  public async sendEmail(data: {
    to: string;
    subject: string;
    html: string;
    priority?: 'high' | 'normal' | 'low';
  }): Promise<void> {
    const result = await this.emailConfig.sendEmail({
      to: data.to,
      subject: data.subject,
      html: data.html,
      priority: data.priority || 'normal',
      from: this.companyEmail,
      fromName: this.companyName,
    });

    if (!result.success) {
      this.logger.error(
        `Failed to send email to ${this.maskEmail(data.to)}: ${result.error}`,
      );
      throw new Error(result.error || 'Failed to send email');
    }

    this.logger.log(
      `Email sent to ${this.maskEmail(data.to)}: ${this.maskString(data.subject)}`,
    );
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

  async sendPasswordResetEmail(
    to: string,
    firstName: string,
    resetToken: string,
  ): Promise<void> {
    const html = resetPasswordTemplate({
      firstName,
      resetLink: `${this.frontendUrl}/reset-password?token=${resetToken}`,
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
      priority: 'high',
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
      subject: 'Confirmation de votre message',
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
      subject: 'Nouveau message de contact',
      html,
      priority: 'normal',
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
      subject: 'Réponse à votre message',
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
      subject: 'Votre profil a été mis à jour',
      html,
      priority: 'normal',
    });
  }

  renderOrderConfirmationHtml(data: OrderConfirmationTemplateData): string {
    return orderConfirmationTemplate(data);
  }

  renderOrderStatusHtml(data: OrderStatusTemplateData): string {
    return orderStatusTemplate(data);
  }

  renderInvoiceHtml(data: InvoiceTemplateData): string {
    return invoiceTemplate(data);
  }

  renderStockAlertSummaryHtml(data: StockAlertSummaryTemplateData): string {
    return stockAlertSummaryTemplate(data);
  }

  // ==================== STOCK ALERT EMAILS ====================

  async sendStockAlertEmail(
    to: string | string[],
    data: StockAlertTemplateData,
  ): Promise<void> {
    const recipients = Array.isArray(to) ? to.join(',') : to;
    const html = stockAlertTemplate(data);

    await this.sendEmail({
      to: recipients,
      subject: `Alerte Stock: ${data.productName}`,
      html,
      priority: 'high',
    });
  }

  async sendStockAlertDigest(
    to: string[],
    alerts: Array<{
      id: string;
      productId: string;
      productName: string;
      reference?: string | null;
      threshold: number;
      currentStock: number;
      createdAt: Date;
    }>,
    type: 'daily' | 'weekly',
  ): Promise<void> {
    if (alerts.length === 0) return;

    const subject =
      type === 'daily'
        ? 'Résumé quotidien des alertes stock'
        : 'Résumé hebdomadaire des alertes stock';
    const products = alerts.map((alert) => ({
      name: alert.productName,
      reference: alert.reference,
      stockQuantity: alert.currentStock,
    }));

    const html = stockAlertSummaryTemplate({
      products,
    });

    await this.sendEmail({
      to: to.join(','),
      subject,
      html,
      priority: 'normal',
    });
  }

  // ==================== ADMIN ALERT EMAILS ====================

  async sendAdminAlert(
    title: string,
    body: string,
    priority: 'low' | 'normal' | 'high' = 'normal',
    metadata?: Record<string, unknown>,
    userEmail?: string,
    userName?: string,
  ): Promise<void> {
    const html = adminAlertSimpleTemplate({
      title,
      body,
      priority,
      metadata,
      userEmail,
      userName,
      maskEmail: (email: string) => this.maskEmail(email),
      maskString: (str: string) => this.maskString(str),
    });

    await this.sendEmail({
      to: this.companyEmail,
      subject: `[ALERTE ADMIN] ${title}`,
      html,
      priority,
    });
  }

  async sendFailedJobsAlert(data: {
    date: string;
    totalFailed: number;
    byQueue: Record<string, number>;
    jobs: Array<{
      jobId: string;
      queueName: string;
      attemptsMade: number;
      failedAt: string;
      error: string;
    }>;
    companyName?: string;
    frontendUrl?: string;
  }): Promise<void> {
    const html = failedJobsSimpleTemplate({
      ...data,
      maskString: (str: string) => this.maskString(str),
    });

    await this.sendEmail({
      to: this.companyEmail,
      subject: `[CRITIQUE] ${data.totalFailed} jobs échoués - ${data.date}`,
      html,
      priority: 'high',
    });
  }

  async sendCommissionReminderEmail(
    to: string,
    data: CommissionReminderTemplateData,
  ): Promise<void> {
    const html = commissionReminderTemplate(data);

    const subject = (() => {
      switch (data.reminderType) {
        case 'reminder_1':
          return `Rappel de commission - ${data.companyName}`;
        case 'reminder_2':
          return `Deuxième rappel de commission - ${data.companyName}`;
        case 'urgent':
          return `URGENT - Commission en retard - ${data.companyName}`;
        case 'suspension':
          return `SUSPENSION - Company désactivée - ${data.companyName}`;
        default:
          return `Commission - ${data.companyName}`;
      }
    })();

    await this.sendEmail({
      to,
      subject,
      html,
      priority:
        data.reminderType === 'urgent' || data.reminderType === 'suspension'
          ? 'high'
          : 'normal',
    });
  }
}
