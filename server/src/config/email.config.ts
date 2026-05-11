import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import { testEmailTemplate } from '@/common/templates/shared';

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  fromName?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
  priority?: 'high' | 'normal' | 'low';
  attachments?: {
    filename: string;
    content?: string | Buffer;
    path?: string;
    contentType?: string;
  }[];
}

export interface Status {
  available: boolean;
  message: string;
  host: string;
  port: number;
  secure: boolean;
  fromEmail: string;
}

export interface EmailStats {
  totalToday: number;
  limit: number;
  available: number;
  isAvailable: boolean;
}

@Injectable()
export class EmailConfig implements OnApplicationBootstrap, OnModuleDestroy {
  private transporter!: Transporter;
  private readonly logger = new Logger(EmailConfig.name);
  private isAvailable: boolean = false;
  readonly fromEmail: string;
  readonly fromName: string;
  private emailSentTimestamps: Date[] = [];

  // Configuration SMTP - Valeurs par défaut (seront écrasées par les variables d'env)
  private emailHost: string = 'smtp.gmail.com';
  private emailPort: number = 587;
  private emailUser: string = '';
  private emailPass: string = '';
  private emailSecure: boolean = false;
  private emailFrom: string = '';

  constructor(private configService: ConfigService) {
    // Lire exclusivement depuis les variables d'environnement
    this.emailUser = this.configService.get<string>('EMAIL_USER') || '';
    this.emailPass = this.configService.get<string>('EMAIL_PASS') || '';
    this.emailFrom =
      this.configService.get<string>('EMAIL_FROM') || this.emailUser;
    this.fromName = this.configService.get<string>('EMAIL_FROM_NAME') || 'SuGu';

    // Configuration SMTP (valeurs par défaut, peuvent être surchargées si fournies)
    this.emailHost =
      this.configService.get<string>('EMAIL_HOST') || 'smtp.gmail.com';
    this.emailPort = this.configService.get<number>('EMAIL_PORT') || 587;
    this.emailSecure = this.configService.get<boolean>('EMAIL_SECURE') || false;

    this.fromEmail = this.emailFrom;

    this.logger.log(
      `Configuration EMAIL chargée - HOST: ${this.emailHost}, USER: ${this.maskEmail(this.emailUser)}`,
    );
  }

  async onApplicationBootstrap() {
    await this.initialize();
  }

  onModuleDestroy() {
    this.close();
  }

  // Méthodes de masking
  private maskEmail(email: string): string {
    if (!email) return '***';
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 2) {
      return `${localPart.charAt(0)}***@${domain}`;
    }
    return `${localPart.substring(0, 2)}***${localPart.charAt(localPart.length - 1)}@${domain}`;
  }

  private maskString(
    str: string,
    showStart: number = 2,
    showEnd: number = 2,
  ): string {
    if (!str || str.length <= showStart + showEnd) {
      return '*'.repeat(Math.min(str.length, 4));
    }
    const start = str.substring(0, showStart);
    const end = str.substring(str.length - showEnd);
    const maskedLength = str.length - showStart - showEnd;
    return `${start}${'*'.repeat(Math.min(maskedLength, 8))}${end}`;
  }

  private maskArrayEmails(emails: string | string[] | undefined): string {
    if (!emails) return 'aucun';
    const emailList = Array.isArray(emails) ? emails : [emails];
    if (emailList.length === 0) return 'aucun';
    if (emailList.length === 1) return this.maskEmail(emailList[0]);
    return `${this.maskEmail(emailList[0])} + ${emailList.length - 1} autre(s)`;
  }

  private async initialize(): Promise<void> {
    // Vérification des variables requises (EMAIL_USER et EMAIL_PASS)
    if (!this.emailUser || !this.emailPass) {
      this.logger.error(
        'Variables EMAIL manquantes : EMAIL_USER et EMAIL_PASS doivent être définis',
      );
      this.isAvailable = false;
      return;
    }

    try {
      this.logger.log(
        `Tentative de connexion SMTP: ${this.emailHost}:${this.emailPort}`,
      );

      // Configuration adaptée selon le port
      const transporterConfig: any = {
        host: this.emailHost,
        port: this.emailPort,
        auth: {
          user: this.emailUser,
          pass: this.emailPass,
        },
        connectionTimeout: 30000,
        greetingTimeout: 30000,
        socketTimeout: 30000,
      };

      // Configuration SSL/TLS selon le port
      if (this.emailPort === 465) {
        transporterConfig.secure = true;
        transporterConfig.tls = {
          rejectUnauthorized: false,
        };
      } else {
        transporterConfig.secure = false;
        transporterConfig.tls = {
          rejectUnauthorized: false,
          ciphers: 'TLSv1.2',
        };
        transporterConfig.requireTLS = true;
      }

      this.transporter = nodemailer.createTransport(transporterConfig);

      // Vérifier la connexion
      await this.transporter.verify();

      this.isAvailable = true;
      this.logger.log(
        `✅ Service EMAIL opérationnel (${this.maskEmail(this.emailUser)}) sur ${this.emailHost}:${this.emailPort}`,
      );
    } catch (error) {
      const msg = (error as Error).message;
      const sanitizedMsg = msg.replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        (email) => this.maskEmail(email),
      );
      this.logger.error(`❌ Échec initialisation EMAIL: ${sanitizedMsg}`);

      if (msg.includes('Invalid login') || msg.includes('535')) {
        this.logger.error(
          '⚠️ Identifiants EMAIL invalides. Solutions possibles :\n' +
            '   1. Vérifiez votre email et mot de passe\n' +
            "   2. Pour Gmail, activez la validation en deux étapes et utilisez un mot de passe d'application\n" +
            '   3. Pour Outlook/Office365, utilisez le mot de passe normal\n' +
            `   4. Configuration actuelle: USER=${this.maskEmail(this.emailUser)}, HOST=${this.emailHost}:${this.emailPort}`,
        );
      }

      this.isAvailable = false;
    }
  }

  async sendEmail(
    options: EmailOptions,
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.isAvailable) {
      this.logger.warn(
        'Service EMAIL indisponible, tentative de reconnexion...',
      );
      await this.initialize();
    }

    if (!this.isAvailable) {
      return { success: false, error: 'Service EMAIL indisponible' };
    }

    try {
      // Préparer les destinataires
      const toAddresses = Array.isArray(options.to)
        ? options.to.join(', ')
        : options.to;
      const ccAddresses = options.cc
        ? Array.isArray(options.cc)
          ? options.cc.join(', ')
          : options.cc
        : undefined;
      const bccAddresses = options.bcc
        ? Array.isArray(options.bcc)
          ? options.bcc.join(', ')
          : options.bcc
        : undefined;

      // Envoi de l'email
      const info = await this.transporter.sendMail({
        from: `${options.fromName || this.fromName} <${options.from || this.fromEmail}>`,
        to: toAddresses,
        subject: options.subject,
        html: options.html,
        text: options.text || this.stripHtml(options.html),
        replyTo: options.replyTo,
        cc: ccAddresses,
        bcc: bccAddresses,
        priority: options.priority || 'normal',
        attachments: options.attachments,
        headers: {
          'X-Priority': this.getPriorityHeader(options.priority),
          'X-Mailer': 'SuGu Email Service',
        },
      });

      this.emailSentTimestamps.push(new Date());
      const messageId =
        info && typeof info === 'object' && 'messageId' in info
          ? String(info.messageId)
          : 'unknown';

      this.logger.log(
        `📧 Email envoyé - Destinataire: ${this.maskArrayEmails(options.to)}, Sujet: ${options.subject.substring(0, 50)}${options.subject.length > 50 ? '...' : ''}`,
      );

      return { success: true, messageId };
    } catch (error) {
      const msg = (error as Error).message;
      const sanitizedMsg = msg.replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        (email) => this.maskEmail(email),
      );
      this.logger.error(`❌ Échec envoi email: ${sanitizedMsg}`);

      // Si erreur d'authentification, marquer comme indisponible
      if (
        msg.includes('Invalid login') ||
        msg.includes('535') ||
        msg.includes('Authentication')
      ) {
        this.isAvailable = false;
        this.logger.warn(
          "⚠️ Problème d'authentification, service email désactivé",
        );
      }

      return { success: false, error: sanitizedMsg };
    }
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private getPriorityHeader(priority?: 'high' | 'normal' | 'low'): string {
    switch (priority) {
      case 'high':
        return '1 (Highest)';
      case 'low':
        return '5 (Lowest)';
      default:
        return '3 (Normal)';
    }
  }

  async sendBulkEmails(
    recipients: { email: string; name?: string }[],
    subject: string,
    getHtml: (recipient: { email: string; name?: string }) => string,
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    this.logger.log(
      `📧 Envoi groupé d'emails - Destinataires: ${recipients.length}, Sujet: ${subject.substring(0, 50)}${subject.length > 50 ? '...' : ''}`,
    );

    for (const recipient of recipients) {
      const result = await this.sendEmail({
        to: recipient.email,
        subject,
        html: getHtml(recipient),
      });

      if (result.success) {
        success++;
      } else {
        failed++;
        errors.push(`${this.maskEmail(recipient.email)}: ${result.error}`);
      }

      // Pause pour éviter le rate limiting
      await this.delay(1000);
    }

    this.logger.log(
      `✅ Envoi groupé terminé - Succès: ${success}, Échecs: ${failed}`,
    );

    return { success, failed, errors };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  isServiceAvailable(): boolean {
    return this.isAvailable;
  }

  getStatus(): Status {
    return {
      available: this.isAvailable,
      message: this.isAvailable
        ? 'Service EMAIL disponible'
        : 'Service non configuré ou identifiants invalides',
      host: this.emailHost,
      port: this.emailPort,
      secure: this.emailSecure,
      fromEmail: this.maskEmail(this.fromEmail) || 'Non configuré',
    };
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.isAvailable) {
        await this.initialize();
      }
      if (this.transporter) {
        await this.transporter.verify();
        return { success: true, message: '✅ Connexion EMAIL réussie' };
      }
      return { success: false, message: 'Transporteur non initialisé' };
    } catch (error) {
      const msg = (error as Error).message;
      const sanitizedMsg = msg.replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        (email) => this.maskEmail(email),
      );
      return {
        success: false,
        message: `❌ Échec de connexion: ${sanitizedMsg}`,
      };
    }
  }

  async sendTestEmail(to: string): Promise<boolean> {
    const html = testEmailTemplate({
      sentAt: new Date().toLocaleString('fr-FR'),
      host: this.emailHost,
      port: this.emailPort,
      secure: this.emailSecure,
      fromEmail: this.maskEmail(this.fromEmail),
    });

    const result = await this.sendEmail({
      to,
      subject: '🔧 Test de configuration EMAIL - SuGu',
      html,
    });

    return result.success;
  }

  close(): void {
    if (this.transporter) {
      this.transporter.close();
      this.logger.log('Connexion EMAIL fermée');
    }
  }

  getFromEmail(): string {
    return this.fromEmail;
  }

  getEmailStats(): EmailStats {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const todayCount = this.emailSentTimestamps.filter(
      (t) => t > oneDayAgo,
    ).length;

    return {
      totalToday: todayCount,
      limit: 500,
      available: Math.max(0, 500 - todayCount),
      isAvailable: this.isAvailable,
    };
  }
}
