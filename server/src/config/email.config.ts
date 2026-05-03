import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import { testEmailTemplate } from '../mail/templates/shared';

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

  // Configuration SMTP
  private readonly emailHost: string;
  private readonly emailPort: number;
  private readonly emailUser: string;
  private readonly emailPass: string;
  private readonly emailSecure: boolean;

  constructor(private configService: ConfigService) {
    // Récupération des variables d'environnement (préfixe EMAIL_)
    this.emailHost =
      process.env.EMAIL_HOST ||
      this.configService.get<string>('EMAIL_HOST') ||
      'smtp.gmail.com';
    this.emailPort = parseInt(
      process.env.EMAIL_PORT ||
        this.configService.get<string>('EMAIL_PORT') ||
        '587',
    );
    this.emailUser =
      process.env.EMAIL_USER ||
      this.configService.get<string>('EMAIL_USER') ||
      '';
    this.emailPass =
      process.env.EMAIL_PASS ||
      this.configService.get<string>('EMAIL_PASS') ||
      '';
    this.emailSecure =
      process.env.EMAIL_SECURE === 'true' ||
      this.configService.get<string>('EMAIL_SECURE') === 'true';

    // Email expéditeur
    this.fromEmail =
      process.env.EMAIL_FROM ||
      this.configService.get<string>('EMAIL_FROM') ||
      this.emailUser;
    this.fromName =
      process.env.EMAIL_FROM_NAME ||
      this.configService.get<string>('EMAIL_FROM_NAME') ||
      'SuGu';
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
    // Vérification des variables requises
    if (!this.emailUser || !this.emailPass) {
      this.logger.error(
        'Variables EMAIL manquantes : EMAIL_USER et EMAIL_PASS doivent être définies',
      );
      this.isAvailable = false;
      return;
    }

    try {
      // Création du transporteur SMTP
      this.transporter = nodemailer.createTransport({
        host: this.emailHost,
        port: this.emailPort,
        secure: this.emailSecure, // true pour 465, false pour 587
        auth: {
          user: this.emailUser,
          pass: this.emailPass,
        },
        // Configuration supplémentaire pour Gmail
        tls: {
          rejectUnauthorized: false, // Utile en développement
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 30000,
      });

      // Vérifier la connexion
      await this.transporter.verify();

      this.isAvailable = true;
      // Log avec email masqué
      this.logger.log(
        `Service EMAIL opérationnel (${this.maskEmail(this.emailUser)})`,
      );
      this.logger.log(` SMTP HOST: ${this.emailHost}:${this.emailPort}`);
    } catch (error) {
      const msg = (error as Error).message;
      const sanitizedMsg = msg.replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        (email) => this.maskEmail(email),
      );
      this.logger.error(`Échec initialisation EMAIL: ${sanitizedMsg}`);

      if (msg.includes('Invalid login') || msg.includes('535')) {
        this.logger.error(
          "⚠️ Identifiants EMAIL invalides. Pour Gmail, utilisez un mot de passe d'application :\n" +
            '   1. Activez la validation en deux étapes\n' +
            "   2. Générez un mot de passe d'application sur https://myaccount.google.com/apppasswords\n" +
            '   3. Utilisez ce mot de passe dans EMAIL_PASS',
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
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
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
          ? // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
            String(info.messageId)
          : 'unknown';

      // Log avec toutes les informations masquées
      this.logger.log(
        `Email envoyé avec succès - Destinataire: ${this.maskArrayEmails(options.to)}, Sujet: ${options.subject.substring(0, 30)}${options.subject.length > 30 ? '...' : ''}, MessageId: ${this.maskString(messageId, 3, 3)}`,
      );

      return { success: true, messageId };
    } catch (error) {
      const msg = (error as Error).message;
      const sanitizedMsg = msg.replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        (email) => this.maskEmail(email),
      );
      this.logger.error(`Échec envoi email: ${sanitizedMsg}`);

      // Si erreur d'authentification, tenter de réinitialiser
      if (msg.includes('Invalid login') || msg.includes('535')) {
        this.isAvailable = false;
        this.logger.warn(
          "Problème d'authentification, tentative de reconnexion...",
        );
        await this.initialize();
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
      `Envoi groupé d'emails - Destinataires: ${recipients.length}, Sujet: ${subject.substring(0, 30)}${subject.length > 30 ? '...' : ''}`,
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
        // Ne pas logger l'email complet dans l'erreur
        errors.push(`${this.maskEmail(recipient.email)}: ${result.error}`);
      }

      // Pause pour éviter le rate limiting de Gmail (max 500/jour)
      await this.delay(1000);
    }

    this.logger.log(
      `Envoi groupé terminé - Succès: ${success}, Échecs: ${failed}`,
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
      await this.transporter.verify();
      return { success: true, message: 'Connexion EMAIL réussie' };
    } catch (error) {
      const msg = (error as Error).message;
      const sanitizedMsg = msg.replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        (email) => this.maskEmail(email),
      );
      return {
        success: false,
        message: `Échec de connexion: ${sanitizedMsg}`,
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
      subject: 'Test de configuration EMAIL',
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
