// contacts.service.ts - Version corrigée
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ContactsRepository } from './contacts.repository';
import {
  CreateContactDto,
  RespondContactDto,
  ContactResponseDto,
  ContactQueryDto,
} from './dto';
import { Contact, Prisma } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { MailService } from '@/mail/mail.service';
import { AppEventsService } from '@/common/events/app-events.service';

@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);
  private readonly adminEmail: string;

  constructor(
    private contactsRepository: ContactsRepository,
    private configService: ConfigService,
    private mailService: MailService,
    private appEventsService: AppEventsService,
  ) {
    this.adminEmail = this.configService.get<string>('EMAIL_USER') || '';

    if (!this.adminEmail) {
      this.logger.warn(
        "EMAIL_USER non configuré dans les variables d'environnement",
      );
    }
  }

  async create(
    createContactDto: CreateContactDto,
  ): Promise<ContactResponseDto> {
    try {
      if (createContactDto.firstName && createContactDto.firstName.length < 2) {
        throw new BadRequestException({
          message: 'Erreur de validation',
          errors: [
            {
              field: 'firstName',
              message: 'Le prénom doit contenir au moins 2 caractères',
              value: createContactDto.firstName,
            },
          ],
        });
      }

      if (createContactDto.lastName && createContactDto.lastName.length < 2) {
        throw new BadRequestException({
          message: 'Erreur de validation',
          errors: [
            {
              field: 'lastName',
              message: 'Le nom doit contenir au moins 2 caractères',
              value: createContactDto.lastName,
            },
          ],
        });
      }

      if (
        createContactDto.firstName &&
        createContactDto.firstName.length > 50
      ) {
        throw new BadRequestException(
          'Le prénom ne peut pas dépasser 50 caractères',
        );
      }

      if (createContactDto.lastName && createContactDto.lastName.length > 50) {
        throw new BadRequestException(
          'Le nom ne peut pas dépasser 50 caractères',
        );
      }

      if (!createContactDto.email)
        throw new BadRequestException("L'email est requis");
      if (!createContactDto.message)
        throw new BadRequestException('Le message est requis');
      if (createContactDto.message.length < 10)
        throw new BadRequestException(
          'Le message doit contenir au moins 10 caractères',
        );
      if (createContactDto.message.length > 2000)
        throw new BadRequestException(
          'Le message ne peut pas dépasser 2000 caractères',
        );

      const contact = await this.contactsRepository.create({
        firstName: createContactDto.firstName || '',
        lastName: createContactDto.lastName || '',
        email: createContactDto.email.toLowerCase(),
        message: createContactDto.message,
        isRead: false,
      });

      await this.mailService.sendContactConfirmationEmail(
        contact.email,
        contact.firstName || '',
        contact.lastName || '',
        contact.message,
      );

      if (this.adminEmail) {
        await this.mailService.sendContactNotificationEmail(this.adminEmail, {
          firstName: contact.firstName || '',
          lastName: contact.lastName || '',
          email: contact.email,
          message: contact.message,
          createdAt: contact.createdAt,
        });
      }

      const unreadCount = await this.getUnreadCount();

      // CORRECTION: Passer l'objet Contact original, pas le DTO
      this.appEventsService.emitContacts({
        type: 'contact:created',
        contact: contact, // ← Contact original de Prisma
        unreadCount: unreadCount.count,
        triggeredBy: contact.email,
      });

      this.logger.log('Message de contact créé');

      return this.toResponseDto(contact);
    } catch (error: unknown) {
      const validationError = error as { name?: string; errors?: any[] };
      if (validationError.name === 'ValidationError') {
        throw new BadRequestException({
          message: 'Erreur de validation',
          errors: validationError.errors,
        });
      }

      if (error instanceof BadRequestException) throw error;

      this.logger.error('Erreur lors de la création du contact');

      throw new BadRequestException({
        message: 'Erreur lors de la création du message de contact',
        errors: [
          {
            field: 'general',
            message: 'Une erreur est survenue, veuillez réessayer',
          },
        ],
      });
    }
  }

  // ==========================================================================
  // 1. respond() - Ajouter vérification idempotence
  // ==========================================================================

  async respond(
    id: string,
    respondContactDto: RespondContactDto,
    adminId: string,
  ): Promise<ContactResponseDto> {
    const contact = await this.contactsRepository.findById(id);

    if (!contact) {
      this.logger.warn('Tentative de réponse à un contact inexistant');
      throw new NotFoundException('Message de contact non trouvé');
    }

    // ✅ AJOUT IDEMPOTENCE : vérifier si déjà répondu
    if (contact.adminResponse) {
      this.logger.debug(
        `Contact ${id} already has a response, returning existing`,
      );
      return this.toResponseDto(contact);
    }

    const updatedContact = await this.contactsRepository.update(id, {
      adminResponse: respondContactDto.response,
      respondedAt: new Date(),
      isRead: true,
    });

    await this.mailService.sendContactReplyEmail(
      contact.email,
      contact.firstName || '',
      contact.lastName || '',
      respondContactDto.response,
    );

    // CORRECTION: Passer l'objet Contact original mis à jour
    this.appEventsService.emitContacts({
      type: 'contact:responded',
      contactId: id,
      contact: updatedContact, // ← Contact original de Prisma
      repliedToEmail: contact.email,
      triggeredBy: adminId,
    });

    this.logger.log('Réponse envoyée pour le contact');

    return this.toResponseDto(updatedContact);
  }

  // ==========================================================================
  // 2. markAsRead() - Ajouter vérification idempotence
  // ==========================================================================

  async markAsRead(
    id: string,
    isRead: boolean,
    adminId: string,
  ): Promise<ContactResponseDto> {
    const contact = await this.contactsRepository.findById(id, true);

    if (!contact) {
      this.logger.warn("Tentative de marquage d'un contact inexistant");
      throw new NotFoundException('Message de contact non trouvé');
    }

    // ✅ AJOUT IDEMPOTENCE : vérifier si déjà dans l'état demandé
    if (contact.isRead === isRead) {
      this.logger.debug(
        `Contact ${id} already has isRead=${isRead}, returning existing`,
      );
      return this.toResponseDto(contact);
    }

    const updatedContact = await this.contactsRepository.update(id, { isRead });

    const unreadCount = await this.getUnreadCount();

    this.appEventsService.emitContacts({
      type: 'contact:read',
      contactId: id,
      unreadCount: unreadCount.count,
      triggeredBy: adminId,
    });

    this.logger.log(`Message marqué comme ${isRead ? 'lu' : 'non lu'}`);

    return this.toResponseDto(updatedContact);
  }

  // ==========================================================================
  // 3. markAllAsRead() - Ajouter vérification idempotence
  // ==========================================================================

  async markAllAsRead(adminId: string): Promise<{ count: number }> {
    // ✅ AJOUT IDEMPOTENCE : vérifier si aucun message non lu
    const unreadBefore = await this.contactsRepository.findUnread();
    if (unreadBefore.length === 0) {
      this.logger.debug('No unread messages to mark, returning early');
      return { count: 0 };
    }

    const count = await this.contactsRepository.markAllAsRead();

    this.appEventsService.emitContacts({
      type: 'contacts:all_read',
      count: count,
      triggeredBy: adminId,
    });

    this.logger.log('Tous les messages marqués comme lus');
    return { count };
  }

  // ==========================================================================
  // 4. remove() - Ajouter vérification idempotence
  // ==========================================================================

  async remove(id: string, adminId: string, permanent = false): Promise<void> {
    const contact = await this.contactsRepository.findById(id, true);

    if (!contact) {
      this.logger.debug(`Contact ${id} already deleted, returning early`);
      return;
    }

    // ✅ AJOUT IDEMPOTENCE : vérifier si déjà soft-deleted pour hard delete
    if (permanent && contact.deletedAt) {
      this.logger.debug(`Contact ${id} already permanently deleted`);
      return;
    }

    if (permanent) {
      await this.contactsRepository.hardDelete(id);
    } else {
      await this.contactsRepository.softDelete(id);
    }

    const unreadCount = await this.getUnreadCount();

    this.appEventsService.emitContacts({
      type: 'contact:deleted',
      contactId: id,
      permanent: permanent,
      unreadCount: unreadCount.count,
      triggeredBy: adminId,
    });

    this.logger.log(`Contact supprimé (permanent: ${permanent})`);
  }

  async findAll(query: ContactQueryDto): Promise<{
    data: ContactResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    unreadCount: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isRead,
      email,
      search,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      showDeleted = false,
      isReplied,
    } = query;

    const skip = (page - 1) * limit;
    const where: Prisma.ContactWhereInput = {};

    if (isRead !== undefined) where.isRead = isRead;
    if (email) where.email = { contains: email, mode: 'insensitive' };
    if (isReplied !== undefined) {
      where.adminResponse = isReplied ? { not: null } : null;
    }

    if (!showDeleted) {
      (where as { deletedAt?: null }).deletedAt = null;
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { message: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const contacts = await this.contactsRepository.findAll({
      skip,
      take: limit,
      where,
      orderBy: { [sortBy]: sortOrder },
      includeDeleted: showDeleted,
    });

    const total = await this.contactsRepository.count(where, showDeleted);
    const unreadContacts = await this.contactsRepository.findUnread();
    const totalPages = Math.ceil(total / limit);

    return {
      data: contacts.map((contact) => this.toResponseDto(contact)),
      total,
      page,
      limit,
      totalPages,
      unreadCount: unreadContacts.length,
    };
  }

  async findById(id: string): Promise<ContactResponseDto> {
    const contact = await this.contactsRepository.findById(id);

    if (!contact) {
      this.logger.warn("Tentative d'accès à un contact inexistant");
      throw new NotFoundException('Message de contact non trouvé');
    }

    return this.toResponseDto(contact);
  }

  async getStatistics(adminId: string): Promise<{
    total: number;
    unread: number;
    responded: number;
    pending: number;
    responseRate: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
  }> {
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [total, unread, responded, today, thisWeek, thisMonth] =
      await Promise.all([
        this.contactsRepository.count(),
        this.contactsRepository.count({ isRead: false }),
        this.contactsRepository.count({ adminResponse: { not: null } }),
        this.contactsRepository.countCreatedSince(startOfDay),
        this.contactsRepository.countCreatedSince(startOfWeek),
        this.contactsRepository.countCreatedSince(startOfMonth),
      ]);

    const pending = total - responded;
    const responseRate = total > 0 ? Math.round((responded / total) * 100) : 0;

    const statistics = {
      total,
      unread,
      responded,
      pending,
      responseRate,
      today,
      thisWeek,
      thisMonth,
    };

    this.appEventsService.emitContacts({
      type: 'contacts:statistics_updated',
      statistics: statistics,
      triggeredBy: adminId,
    });

    return statistics;
  }

  async getUnreadCount(): Promise<{ count: number }> {
    const unreadContacts = await this.contactsRepository.findUnread();
    return { count: unreadContacts.length };
  }

  // Méthode de transformation DTO (uniquement pour les réponses API)
  private toResponseDto(contact: Contact): ContactResponseDto {
    return {
      id: contact.id,
      firstName: contact.firstName || '',
      lastName: contact.lastName || '',
      fullName:
        `${contact.firstName || ''} ${contact.lastName || ''}`.trim() ||
        'Anonyme',
      email: contact.email,
      message: contact.message,
      isRead: contact.isRead,
      adminResponse: contact.adminResponse,
      respondedAt: contact.respondedAt,
      respondedBy:
        (contact as { respondedBy?: string | null }).respondedBy ?? null,
      createdAt: contact.createdAt,
      updatedAt:
        (contact as { updatedAt?: Date }).updatedAt ?? contact.createdAt,
      userId: null,
    };
  }
}
