import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AuditAction, Prisma } from '@prisma/client';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  private maskSensitiveData(data: unknown): unknown {
    if (!data || typeof data !== 'object') {
      return data;
    }

    const masked = { ...data } as Record<string, unknown>;
    const sensitiveFields = [
      'email',
      'password',
      'firstName',
      'lastName',
      'prenom',
      'nom',
      'phone',
    ];

    sensitiveFields.forEach((field) => {
      if (masked[field]) {
        const value = masked[field];
        if (typeof value === 'string') {
          if (field === 'email') {
            // Masquer email: user***@domain.com
            const [local, domain] = value.split('@');
            masked[field] = `${local.substring(0, 3)}***@${domain}`;
          } else if (field === 'password') {
            // Masquer mot de passe complètement
            masked[field] = '***MASKED***';
          } else if (field === 'phone') {
            // Masquer téléphone: +33 *** ** ** **
            masked[field] = value.replace(
              /(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/,
              '$1 *** ** ** **',
            );
          } else {
            // Masquer noms/prénoms: pre*** nom***
            masked[field] = value.substring(0, 3) + '***';
          }
        }
      }
    });

    return masked;
  }

  async logUserAction(
    userId: string,
    action: AuditAction,
    metadata: Record<string, Prisma.InputJsonValue>,
  ) {
    const maskedMetadata = this.maskSensitiveData(
      metadata as Record<string, unknown>,
    ) as Record<string, Prisma.InputJsonValue>;

    return this.prisma.auditLog.create({
      data: {
        user: {
          connect: { id: userId },
        },
        action,
        entity: 'USER',
        metadata: maskedMetadata,
      },
    });
  }

  // ✅ Nouvelle méthode log pour compatibilité
  async log(data: {
    action: AuditAction;
    entity: string;
    entityId?: string;
    userId?: string;
    oldValues?: Prisma.InputJsonValue;
    newValues?: Prisma.InputJsonValue;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, Prisma.InputJsonValue>;
  }) {
    const maskedMetadata = this.maskSensitiveData({
      ...data.metadata,
      oldValues: data.oldValues,
      newValues: data.newValues,
    }) as Record<string, Prisma.InputJsonValue>;

    return this.prisma.auditLog.create({
      data: {
        action: data.action,
        entity: data.entity,
        entityId: data.entityId,
        userId: data.userId,
        oldValue: data.oldValues,
        newValue: data.newValues,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        metadata: maskedMetadata,
      },
    });
  }
}
