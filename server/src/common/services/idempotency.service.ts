// idempotency.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '@/cache/redis.service';

export interface IdempotencyRecord {
  status: 'pending' | 'completed' | 'failed';
  response: any;
  error?: string;
  createdAt: Date;
}

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);
  private readonly TTL_SUCCESS = 3600; // 1 heure
  private readonly TTL_PENDING = 60; // 60 secondes timeout

  constructor(private readonly redis: RedisService) {}

  private key(prefix: string, idempotencyKey: string): string {
    return `idempotency:${prefix}:${idempotencyKey}`;
  }

  /**
   * Tente d'exécuter une opération de façon idempotente
   * @returns response (nouvelle ou mise en cache)
   */
  async execute<T>(
    prefix: string,
    idempotencyKey: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const cacheKey = this.key(prefix, idempotencyKey);
    
    // 1. Vérifier si déjà complété
    const cached = await this.redis.get<IdempotencyRecord>(cacheKey);
    
    if (cached) {
      if (cached.status === 'completed') {
        this.logger.debug(`Idempotency hit: ${cacheKey}`);
        return cached.response as T;
      }
      
      if (cached.status === 'pending') {
        // Attendre max 5 secondes pour le résultat en cours
        for (let i = 0; i < 10; i++) {
          await new Promise(resolve => setTimeout(resolve, 500));
          const retry = await this.redis.get<IdempotencyRecord>(cacheKey);
          if (retry?.status === 'completed') {
            return retry.response as T;
          }
          if (retry?.status === 'failed') {
            throw new Error(retry.error);
          }
        }
        throw new Error('Operation timeout - please retry');
      }
      
      if (cached.status === 'failed') {
        throw new Error(cached.error);
      }
    }
    
    // 2. Marquer comme pending
    const pendingRecord: IdempotencyRecord = {
      status: 'pending',
      response: null,
      createdAt: new Date(),
    };
    await this.redis.set(cacheKey, pendingRecord, this.TTL_PENDING);
    
    // 3. Exécuter l'opération
    try {
      const result = await operation();
      
      // 4. Marquer comme complété
      const completedRecord: IdempotencyRecord = {
        status: 'completed',
        response: result,
        createdAt: new Date(),
      };
      await this.redis.set(cacheKey, completedRecord, this.TTL_SUCCESS);
      
      return result;
    } catch (error) {
      // 5. Marquer comme échoué
      const failedRecord: IdempotencyRecord = {
        status: 'failed',
        response: null,
        error: (error as Error).message,
        createdAt: new Date(),
      };
      await this.redis.set(cacheKey, failedRecord, this.TTL_PENDING); // TTL court pour retry
      
      throw error;
    }
  }

  /**
   * Supprime un enregistrement d'idempotence (après opération critique)
   */
  async invalidate(prefix: string, idempotencyKey: string): Promise<void> {
    await this.redis.del(this.key(prefix, idempotencyKey));
  }
}