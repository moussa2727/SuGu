// src/cache/redis-session.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from './redis.service';

export interface SessionData {
  id: string;
  userId: string;
  email: string;
  role: string;
  ipAddress: string;
  userAgent: string;
  isRememberMe: boolean;
  socketId?: string;
  lastActivity: number;
  createdAt: number;
}

@Injectable()
export class RedisSessionService {
  private readonly logger = new Logger(RedisSessionService.name);

  private readonly SESSION_TTL = 15 * 60;
  private readonly REMEMBER_ME_TTL = 7 * 24 * 3600;
  private readonly BLACKLIST_TTL = 24 * 3600;

  constructor(private readonly redisService: RedisService) {}

  async storeSession(
    sessionId: string,
    data: Omit<SessionData, 'id' | 'createdAt'>,
  ): Promise<void> {
    const ttl = data.isRememberMe ? this.REMEMBER_ME_TTL : this.SESSION_TTL;

    const session: SessionData = {
      id: sessionId,
      ...data,
      createdAt: Date.now(),
    };

    const pipeline = this.redisService.getClient().pipeline();

    pipeline.setex(`session:${sessionId}`, ttl, JSON.stringify(session));
    pipeline.sadd(`user:sessions:${data.userId}`, sessionId);
    pipeline.expire(`user:sessions:${data.userId}`, ttl);

    if (data.socketId) {
      pipeline.setex(`socket:${data.socketId}`, ttl, sessionId);
    }

    await pipeline.exec();

    this.logger.debug('');
  }

  async getSession(sessionId: string): Promise<SessionData | null> {
    const data = await this.redisService
      .getClient()
      .get(`session:${sessionId}`);
    return data ? (JSON.parse(data) as SessionData) : null;
  }

  async updateSessionActivity(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      session.lastActivity = Date.now();
      const ttl = session.isRememberMe
        ? this.REMEMBER_ME_TTL
        : this.SESSION_TTL;
      await this.redisService
        .getClient()
        .setex(`session:${sessionId}`, ttl, JSON.stringify(session));
    }
  }

  async updateSocketId(sessionId: string, socketId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      session.socketId = socketId;
      const ttl = session.isRememberMe
        ? this.REMEMBER_ME_TTL
        : this.SESSION_TTL;

      const pipeline = this.redisService.getClient().pipeline();
      pipeline.setex(`session:${sessionId}`, ttl, JSON.stringify(session));
      pipeline.setex(`socket:${socketId}`, ttl, sessionId);
      await pipeline.exec();
    }
  }

  async invalidateSession(sessionId: string, reason: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      const pipeline = this.redisService.getClient().pipeline();

      pipeline.setex(
        `blacklist:session:${sessionId}`,
        this.BLACKLIST_TTL,
        JSON.stringify({
          reason,
          revokedAt: Date.now(),
          userId: session.userId,
        }),
      );

      pipeline.srem(`user:sessions:${session.userId}`, sessionId);

      if (session.socketId) {
        pipeline.del(`socket:${session.socketId}`);
      }

      pipeline.del(`session:${sessionId}`);

      await pipeline.exec();
      this.logger.debug('');
    }
  }

  async invalidateAllUserSessions(
    userId: string,
    reason: string,
  ): Promise<number> {
    const sessionIds = await this.redisService
      .getClient()
      .smembers(`user:sessions:${userId}`);

    if (sessionIds.length === 0) return 0;

    const pipeline = this.redisService.getClient().pipeline();

    for (const sessionId of sessionIds) {
      const session = await this.getSession(sessionId);
      if (session?.socketId) {
        pipeline.del(`socket:${session.socketId}`);
      }
      pipeline.setex(
        `blacklist:session:${sessionId}`,
        this.BLACKLIST_TTL,
        JSON.stringify({ reason, userId }),
      );
      pipeline.del(`session:${sessionId}`);
    }

    pipeline.del(`user:sessions:${userId}`);
    await pipeline.exec();

    this.logger.debug('');
    return sessionIds.length;
  }

  async isSessionBlacklisted(sessionId: string): Promise<boolean> {
    const blacklisted = await this.redisService
      .getClient()
      .get(`blacklist:session:${sessionId}`);
    return !!blacklisted;
  }

  async getUserSessions(userId: string): Promise<SessionData[]> {
    const sessionIds = await this.redisService
      .getClient()
      .smembers(`user:sessions:${userId}`);
    const sessions = await Promise.all(
      sessionIds.map((id) => this.getSession(id)),
    );
    return sessions.filter((s): s is SessionData => s !== null);
  }

  async getSessionBySocketId(socketId: string): Promise<SessionData | null> {
    const sessionId = await this.redisService
      .getClient()
      .get(`socket:${socketId}`);
    if (sessionId) {
      return this.getSession(sessionId);
    }
    return null;
  }

  async blacklistToken(
    token: string,
    expiresAt: Date,
    reason: string,
  ): Promise<void> {
    const ttl = Math.max(
      0,
      Math.floor((expiresAt.getTime() - Date.now()) / 1000),
    );
    if (ttl > 0) {
      await this.redisService
        .getClient()
        .setex(
          `blacklist:token:${token}`,
          ttl,
          JSON.stringify({ reason, revokedAt: Date.now() }),
        );
    }
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const blacklisted = await this.redisService
      .getClient()
      .get(`blacklist:token:${token}`);
    return !!blacklisted;
  }

  async validateSession(
    sessionId: string,
  ): Promise<{ valid: boolean; session?: SessionData; reason?: string }> {
    const session = await this.getSession(sessionId);
    if (!session) {
      return { valid: false, reason: '' };
    }

    const isBlacklisted = await this.isSessionBlacklisted(sessionId);
    if (isBlacklisted) {
      return { valid: false, reason: '' };
    }

    const inactivityTime = Date.now() - session.lastActivity;
    if (inactivityTime > 30 * 60 * 1000 && !session.isRememberMe) {
      await this.invalidateSession(sessionId, '');
      return { valid: false, reason: '' };
    }

    await this.updateSessionActivity(sessionId);

    return { valid: true, session };
  }

  async getActiveSessionsCount(): Promise<number> {
    const keys = await this.redisService.getClient().keys('session:*');
    return keys.filter((k) => !k.startsWith('blacklist:')).length;
  }

  async getOnlineUsers(): Promise<{ userId: string; sessionId: string }[]> {
    const keys = await this.redisService.getClient().keys('session:*');
    const users: { userId: string; sessionId: string }[] = [];

    for (const key of keys) {
      if (!key.startsWith('blacklist:')) {
        const sessionId = key.replace('session:', '');
        const sessionData = await this.redisService.getClient().get(key);
        if (sessionData) {
          try {
            const parsed = JSON.parse(sessionData) as unknown;
            const session = this.validateSessionData(parsed);
            if (session?.userId) {
              users.push({ userId: session.userId, sessionId });
            }
          } catch {
            // Ignorer les sessions invalides
          }
        }
      }
    }

    return users;
  }

  private validateSessionData(
    data: unknown,
  ): { userId: string; [key: string]: unknown } | null {
    if (
      data &&
      typeof data === 'object' &&
      'userId' in data &&
      typeof data.userId === 'string'
    ) {
      return data as { userId: string; [key: string]: unknown };
    }
    return null;
  }

  async cleanupExpiredSessions(): Promise<number> {
    const keys = await this.redisService.getClient().keys('session:*');
    let cleaned = 0;

    for (const key of keys) {
      if (!key.startsWith('blacklist:')) {
        const sessionId = key.replace('session:', '');
        const session = await this.getSession(sessionId);
        if (session && session.lastActivity < Date.now() - 24 * 3600 * 1000) {
          await this.invalidateSession(sessionId, '');
          cleaned++;
        }
      }
    }

    this.logger.log('');
    return cleaned;
  }

  async cacheUser(
    userId: string,
    userData: any,
    ttl: number = 3600,
  ): Promise<void> {
    await this.redisService
      .getClient()
      .setex(`user:${userId}`, ttl, JSON.stringify(userData));
  }

  async cacheUserByEmail(
    email: string,
    userData: any,
    ttl: number = 3600,
  ): Promise<void> {
    await this.redisService
      .getClient()
      .setex(`user:email:${email}`, ttl, JSON.stringify(userData));
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.redisService.getClient().del(`user:${userId}`);
  }

  async invalidateUserByEmail(email: string): Promise<void> {
    await this.redisService.getClient().del(`user:email:${email}`);
  }

  async invalidatePattern(pattern: string): Promise<number> {
    const keys = await this.redisService.getClient().keys(pattern);
    if (keys.length > 0) {
      await this.redisService.getClient().del(...keys);
    }
    return keys.length;
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.redisService.getClient().ping();
      return true;
    } catch {
      return false;
    }
  }
}
