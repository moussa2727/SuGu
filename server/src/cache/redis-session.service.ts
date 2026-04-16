// src/cache/redis-session.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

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
export class RedisSessionService implements OnModuleInit {
  private readonly logger = new Logger(RedisSessionService.name);
  private client!: Redis;

  private readonly SESSION_TTL = 15 * 60; // 15 minutes
  private readonly REMEMBER_ME_TTL = 7 * 24 * 3600; // 7 days
  private readonly BLACKLIST_TTL = 24 * 3600; // 24 hours

  onModuleInit() {
    this.client = new Redis(process.env.REDIS_URL!);

    this.client.on('connect', () => {
      this.logger.log('RedisSessionService: Redis connecté');
    });

    this.client.on('error', (error) => {
      this.logger.error('RedisSessionService: Erreur Redis:', error);
    });

    this.client.on('close', () => {
      this.logger.warn('RedisSessionService: Redis connexion fermée');
    });
  }

  // ==================== SESSION MANAGEMENT ====================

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

    const pipeline = this.client.pipeline();

    // Store session
    pipeline.setex(`session:${sessionId}`, ttl, JSON.stringify(session));

    // Add to user sessions index
    pipeline.sadd(`user:sessions:${data.userId}`, sessionId);
    pipeline.expire(`user:sessions:${data.userId}`, ttl);

    // Store socket mapping if present
    if (data.socketId) {
      pipeline.setex(`socket:${data.socketId}`, ttl, sessionId);
    }

    await pipeline.exec();

    this.logger.debug(`Session stockée: ${sessionId} pour user ${data.userId}`);
  }

  async getSession(sessionId: string): Promise<SessionData | null> {
    const data = await this.client.get(`session:${sessionId}`);
    return data ? (JSON.parse(data) as SessionData) : null;
  }

  async updateSessionActivity(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      session.lastActivity = Date.now();
      const ttl = session.isRememberMe
        ? this.REMEMBER_ME_TTL
        : this.SESSION_TTL;
      await this.client.setex(
        `session:${sessionId}`,
        ttl,
        JSON.stringify(session),
      );
    }
  }

  async updateSocketId(sessionId: string, socketId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      session.socketId = socketId;
      const ttl = session.isRememberMe
        ? this.REMEMBER_ME_TTL
        : this.SESSION_TTL;

      const pipeline = this.client.pipeline();
      pipeline.setex(`session:${sessionId}`, ttl, JSON.stringify(session));
      pipeline.setex(`socket:${socketId}`, ttl, sessionId);
      await pipeline.exec();
    }
  }

  async invalidateSession(sessionId: string, reason: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      const pipeline = this.client.pipeline();

      // Blacklist the session
      pipeline.setex(
        `blacklist:session:${sessionId}`,
        this.BLACKLIST_TTL,
        JSON.stringify({
          reason,
          revokedAt: Date.now(),
          userId: session.userId,
        }),
      );

      // Remove from user sessions index
      pipeline.srem(`user:sessions:${session.userId}`, sessionId);

      // Remove socket mapping
      if (session.socketId) {
        pipeline.del(`socket:${session.socketId}`);
      }

      // Delete session
      pipeline.del(`session:${sessionId}`);

      await pipeline.exec();
      this.logger.debug(`Session invalidée: ${sessionId}, raison: ${reason}`);
    }
  }

  async invalidateAllUserSessions(
    userId: string,
    reason: string,
  ): Promise<number> {
    const sessionIds = await this.client.smembers(`user:sessions:${userId}`);

    if (sessionIds.length === 0) return 0;

    const pipeline = this.client.pipeline();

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

    this.logger.debug(
      `${sessionIds.length} sessions invalidées pour user ${userId}`,
    );
    return sessionIds.length;
  }

  async isSessionBlacklisted(sessionId: string): Promise<boolean> {
    const blacklisted = await this.client.get(`blacklist:session:${sessionId}`);
    return !!blacklisted;
  }

  async getUserSessions(userId: string): Promise<SessionData[]> {
    const sessionIds = await this.client.smembers(`user:sessions:${userId}`);
    const sessions = await Promise.all(
      sessionIds.map((id) => this.getSession(id)),
    );
    return sessions.filter((s): s is SessionData => s !== null);
  }

  async getSessionBySocketId(socketId: string): Promise<SessionData | null> {
    const sessionId = await this.client.get(`socket:${socketId}`);
    if (sessionId) {
      return this.getSession(sessionId);
    }
    return null;
  }

  // ==================== TOKEN BLACKLIST ====================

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
      await this.client.setex(
        `blacklist:token:${token}`,
        ttl,
        JSON.stringify({ reason, revokedAt: Date.now() }),
      );
    }
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const blacklisted = await this.client.get(`blacklist:token:${token}`);
    return !!blacklisted;
  }

  // ==================== SESSION VALIDATION ====================

  async validateSession(
    sessionId: string,
  ): Promise<{ valid: boolean; session?: SessionData; reason?: string }> {
    // Check if session exists
    const session = await this.getSession(sessionId);
    if (!session) {
      return { valid: false, reason: 'SESSION_NOT_FOUND' };
    }

    // Check if blacklisted
    const isBlacklisted = await this.isSessionBlacklisted(sessionId);
    if (isBlacklisted) {
      return { valid: false, reason: 'SESSION_BLACKLISTED' };
    }

    // Check activity timeout (30 minutes inactivity)
    const inactivityTime = Date.now() - session.lastActivity;
    if (inactivityTime > 30 * 60 * 1000 && !session.isRememberMe) {
      await this.invalidateSession(sessionId, 'INACTIVITY_TIMEOUT');
      return { valid: false, reason: 'INACTIVITY_TIMEOUT' };
    }

    // Update last activity
    await this.updateSessionActivity(sessionId);

    return { valid: true, session };
  }

  // ==================== STATISTICS ====================

  async getActiveSessionsCount(): Promise<number> {
    const keys = await this.client.keys('session:*');
    return keys.filter((k) => !k.startsWith('blacklist:')).length;
  }

  async getOnlineUsers(): Promise<{ userId: string; sessionId: string }[]> {
    const keys = await this.client.keys('session:*');
    const users: { userId: string; sessionId: string }[] = [];

    for (const key of keys) {
      if (!key.startsWith('blacklist:')) {
        const sessionId = key.replace('session:', '');
        const sessionData = await this.client.get(key);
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

  /**
   * Valide et type les données de session
   */
  private validateSessionData(
    data: unknown,
  ): { userId: string; [key: string]: unknown } | null {
    if (
      data &&
      typeof data === 'object' &&
      'userId' in data &&
      typeof (data as { userId: unknown }).userId === 'string'
    ) {
      return data as { userId: string; [key: string]: unknown };
    }
    return null;
  }

  async cleanupExpiredSessions(): Promise<number> {
    const keys = await this.client.keys('session:*');
    let cleaned = 0;

    for (const key of keys) {
      if (!key.startsWith('blacklist:')) {
        const sessionId = key.replace('session:', '');
        const session = await this.getSession(sessionId);
        if (session && session.lastActivity < Date.now() - 24 * 3600 * 1000) {
          await this.invalidateSession(sessionId, 'CLEANUP_EXPIRED');
          cleaned++;
        }
      }
    }

    this.logger.log(`${cleaned} sessions expirées nettoyées`);
    return cleaned;
  }

  // ==================== CACHE UTILITIES ====================

  async cacheUser(
    userId: string,
    userData: any,
    ttl: number = 3600,
  ): Promise<void> {
    await this.client.setex(`user:${userId}`, ttl, JSON.stringify(userData));
  }

  async cacheUserByEmail(
    email: string,
    userData: any,
    ttl: number = 3600,
  ): Promise<void> {
    await this.client.setex(
      `user:email:${email}`,
      ttl,
      JSON.stringify(userData),
    );
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.client.del(`user:${userId}`);
  }

  async invalidateUserByEmail(email: string): Promise<void> {
    await this.client.del(`user:email:${email}`);
  }

  async invalidatePattern(pattern: string): Promise<number> {
    const keys = await this.client.keys(pattern);
    if (keys.length > 0) {
      await this.client.del(...keys);
    }
    return keys.length;
  }

  // ==================== HEALTH CHECK ====================

  async healthCheck(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch {
      return false;
    }
  }
}
