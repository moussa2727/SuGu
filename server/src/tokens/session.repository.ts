import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { Session, RevocationReason } from '@prisma/client';
import { AuthConstants } from '@/common/constants/auth.constants';

@Injectable()
export class SessionRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    userId: string;
    sessionId: string;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Session> {
    return this.prisma.session.create({
      data: {
        userId: data.userId,
        sessionId: data.sessionId,
        expiresAt: data.expiresAt,
        isActive: true,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
        lastActivity: new Date(),
      },
    });
  }

  async findActiveSession(sessionId: string): Promise<Session | null> {
    return this.prisma.session.findFirst({
      where: {
        sessionId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async findByUserId(userId: string): Promise<Session[]> {
    return this.prisma.session.findMany({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActivity: 'desc' },
    });
  }

  async deactivate(id: string, reason?: RevocationReason): Promise<void> {
    await this.prisma.session.update({
      where: { id },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: reason,
      },
    });
  }

  async deactivateAllForUser(
    userId: string,
    reason?: RevocationReason,
  ): Promise<number> {
    const result = await this.prisma.session.updateMany({
      where: {
        userId,
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: reason,
      },
    });
    return result.count;
  }

  async updateLastActivity(id: string): Promise<void> {
    await this.prisma.session.update({
      where: { id },
      data: {
        lastActivity: new Date(),
      },
    });
  }

  async cleanupInactiveSessions(inactivityLimit: Date): Promise<number> {
    const result = await this.prisma.session.updateMany({
      where: {
        lastActivity: { lt: inactivityLimit },
        isActive: true,
      },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: AuthConstants.REVOCATION_REASONS.INACTIVITY,
      },
    });
    return result.count;
  }

  // session.repository.ts - ajouter cette méthode

  /**
   * Met à jour l'expiration d'une session (utilisé lors du refresh)
   */
  async updateExpiration(sessionId: string, newExpiresAt: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: { sessionId, isActive: true },
      data: {
        expiresAt: newExpiresAt,
        lastActivity: new Date(),
      },
    });
  }

  /**
   * Nettoie les sessions expirées (synchro avec les refresh tokens)
   */
  async cleanupExpiredSessions(): Promise<number> {
    // Désactiver les sessions dont le refresh token est expiré ou inactif
    const expiredSessions = await this.prisma.session.findMany({
      where: {
        isActive: true,
        OR: [
          { expiresAt: { lt: new Date() } },
          {
            sessionId: {
              notIn: (
                await this.prisma.refreshToken.findMany({
                  where: { isActive: true, expiresAt: { gt: new Date() } },
                  select: { sessionId: true },
                })
              ).map((t) => t.sessionId),
            },
          },
        ],
      },
      select: { id: true },
    });

    if (expiredSessions.length === 0) return 0;

    const result = await this.prisma.session.updateMany({
      where: { id: { in: expiredSessions.map((s) => s.id) } },
      data: {
        isActive: false,
        deactivatedAt: new Date(),
        revocationReason: RevocationReason.SESSION_EXPIRED,
      },
    });

    return result.count;
  }

  async countActiveForUser(userId: string): Promise<number> {
    return this.prisma.session.count({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });
  }
}
