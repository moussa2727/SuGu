import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { AuditAction, Prisma } from '@prisma/client';
import { LoggerSanitizer } from '@/common/utils/logger-sanitizer.util';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  private maskSensitiveData(data: unknown): unknown {
    if (!data || typeof data !== 'object') {
      return data;
    }

    return LoggerSanitizer.sanitizeObject(data as Record<string, unknown>);
  }

  async logUserAction(
    userId: string,
    action: AuditAction,
    metadata: Record<string, Prisma.InputJsonValue>,
  ) {
    const maskedMetadata = this.maskSensitiveData(metadata) as Record<
      string,
      Prisma.InputJsonValue
    >;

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
