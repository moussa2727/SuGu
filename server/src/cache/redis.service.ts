// ==================== FILE: cache/redis.service.ts ====================
import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import Redis from 'ioredis';
import { gzip, gunzip } from 'zlib';
import { promisify } from 'util';

const gzipAsync = promisify(gzip);
const gunzipAsync = promisify(gunzip);

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis = null!;
  private readonly defaultTTL = 1800;

  async onModuleInit() {
    const redisUrl = process.env.REDIS_URL;

    // Si Redis est désactivé, ne pas initialiser
    if (process.env.REDIS_ENABLED === 'false') {
      this.logger.log('Redis est désactivé par configuration');
      return;
    }

    if (!redisUrl) {
      this.logger.warn('REDIS_URL non définie, Redis désactivé');
      return;
    }

    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 5) {
          this.logger.error(
            `Redis inaccessible après ${times} tentatives, arrêt des retries`,
          );
          return null; // Arrêter les retries
        }
        return Math.min(times * 100, 3000);
      },
      enableReadyCheck: true,
      keepAlive: 30000,
      lazyConnect: true, // Connexion paresseuse
    });

    this.client.on('connect', () => {
      this.logger.log('Redis connecté');
    });

    this.client.on('error', (error) => {
      this.logger.error('Erreur Redis:', error.message);
    });

    this.client.on('close', () => {
      this.logger.warn('Redis connexion fermée');
    });

    try {
      await this.client.connect();
      await this.client.ping();
      this.logger.log('Redis connecté avec succès');
    } catch (error) {
      this.logger.error(
        'Connexion Redis échouée, le cache sera indisponible',
        error,
      );
    }
  }
  async onModuleDestroy() {
    await this.client?.quit();
  }

  // Compression utilities
  private async compressData(data: unknown): Promise<Buffer> {
    const jsonString = JSON.stringify(data);
    const shouldCompress = jsonString.length > 1024; // Compress if > 1KB

    if (shouldCompress) {
      const compressed = await gzipAsync(Buffer.from(jsonString, 'utf8'));
      return Buffer.concat([Buffer.from('gzip:'), compressed]);
    }

    return Buffer.from(jsonString, 'utf8');
  }

  private async decompressData(buffer: Buffer): Promise<unknown> {
    const data = buffer.toString('utf8');

    if (data.startsWith('gzip:')) {
      const compressed = buffer.slice(5); // Remove 'gzip:' prefix
      const decompressed = await gunzipAsync(compressed);
      return JSON.parse(decompressed.toString('utf8'));
    }

    return JSON.parse(data);
  }

  // Opérations CRUD avec compression
  async set(key: string, value: unknown, ttl?: number): Promise<void> {
    const compressed = await this.compressData(value);
    await this.client.setex(key, ttl || this.defaultTTL, compressed);
  }

  async get<T>(key: string): Promise<T | null> {
    const value = await this.client.getBuffer(key);
    if (!value) return null;

    try {
      return (await this.decompressData(value)) as T;
    } catch (error) {
      this.logger.error(`Erreur décompression pour clé ${key}:`, error);
      return null;
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }
  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }
  async expire(key: string, seconds: number): Promise<void> {
    await this.client.expire(key, seconds);
  }
  async ttl(key: string): Promise<number> {
    return await this.client.ttl(key);
  }
  async incr(key: string): Promise<number> {
    return await this.client.incr(key);
  }
  async decr(key: string): Promise<number> {
    return await this.client.decr(key);
  }

  // Opérations batch avec pipeline natif
  async setBatch(
    entries: Array<{ key: string; value: unknown; ttl?: number }>,
  ): Promise<void> {
    const pipeline = this.client.pipeline();
    entries.forEach(({ key, value, ttl }) =>
      pipeline.setex(key, ttl || this.defaultTTL, JSON.stringify(value)),
    );
    await pipeline.exec();
  }

  async getBatch<T>(
    keys: string[],
  ): Promise<Array<{ key: string; value: T | null }>> {
    const pipeline = this.client.pipeline();
    keys.forEach((key) => pipeline.getBuffer(key));
    const results = await pipeline.exec();

    return Promise.all(
      (results ?? []).map(async ([, value], i) => ({
        key: keys[i],
        value: value
          ? ((await this.decompressData(value as Buffer)) as T)
          : null,
      })),
    );
  }

  async delPattern(pattern: string): Promise<number> {
    const keys = await this.client.keys(pattern);
    if (keys.length) await this.client.del(...keys);
    return keys.length;
  }

  async delPatterns(patterns: string[]): Promise<number> {
    const allKeys = await Promise.all(patterns.map((p) => this.client.keys(p)));
    const uniqueKeys = [...new Set(allKeys.flat())];
    if (uniqueKeys.length) await this.client.del(...uniqueKeys);
    return uniqueKeys.length;
  }

  // Opérations Hash
  async hset(key: string, field: string, value: unknown): Promise<void> {
    await this.client.hset(key, field, JSON.stringify(value));
  }

  async hget<T>(key: string, field: string): Promise<T | null> {
    const value = await this.client.hget(key, field);
    return value ? (JSON.parse(value) as T) : null;
  }

  async hgetall<T extends Record<string, unknown>>(key: string): Promise<T> {
    const data = await this.client.hgetall(key);
    const parsed: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) {
      try {
        parsed[k] = JSON.parse(v);
      } catch {
        parsed[k] = v;
      }
    }
    return parsed as T;
  }

  async hdel(key: string, field: string): Promise<void> {
    await this.client.hdel(key, field);
  }

  // Cache avec factory pattern
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl?: number,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;
    const value = await factory();
    await this.set(key, value, ttl);
    return value;
  }

  // Session management simplifiée
  async storeSession(sessionId: string, data: any, ttl: number): Promise<void> {
    await this.set(`session:${sessionId}`, data, ttl);
    if (data && typeof data === 'object' && 'userId' in data) {
      const userId = (data as { userId?: string | number }).userId;
      if (userId) {
        const userIdStr = String(userId);
        await this.client.sadd(`user:sessions:${userIdStr}`, sessionId);
        await this.expire(`user:sessions:${userIdStr}`, ttl);
      }
    }
  }

  async getSession(sessionId: string): Promise<any> {
    return this.get(`session:${sessionId}`);
  }

  async deleteSession(sessionId: string, userId?: string): Promise<void> {
    await this.del(`session:${sessionId}`);
    if (userId) await this.client.srem(`user:sessions:${userId}`, sessionId);
  }

  // Health check
  async health(): Promise<{
    connected: boolean;
    memory: string;
    keys: number;
  }> {
    try {
      const info = await this.client.info('memory');
      return {
        connected: this.client.status === 'ready',
        memory:
          info
            .split('\r\n')
            .find((l) => l.startsWith('used_memory_human:'))
            ?.split(':')[1] || 'unknown',
        keys: await this.client.dbsize(),
      };
    } catch {
      return { connected: false, memory: 'unknown', keys: 0 };
    }
  }

  getClient(): Redis {
    return this.client;
  }
}
