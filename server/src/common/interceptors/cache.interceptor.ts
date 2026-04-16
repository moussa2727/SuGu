import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { RedisService } from '../../cache/redis.service';

export const CACHE_KEY_METADATA = 'cache_key';
export const CACHE_TTL_METADATA = 'cache_ttl';

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheInterceptor.name);

  constructor(
    private readonly redisService: RedisService,
    private readonly reflector: Reflector,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    // Récupération des métadonnées
    const cacheKey = this.reflector.get<string>(
      CACHE_KEY_METADATA,
      context.getHandler(),
    );
    const ttl = this.reflector.get<number>(
      CACHE_TTL_METADATA,
      context.getHandler(),
    );

    // Pas de cache si pas de clé
    if (!cacheKey) {
      return next.handle();
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: { id: string } }>();
    const user = request.user;

    // Génération de la clé de cache avec contexte utilisateur
    const finalKey = user?.id ? `${cacheKey}:user:${user.id}` : cacheKey;

    try {
      // Tentative de lecture du cache
      const cache = await this.redisService.get(finalKey);

      if (cache !== null) {
        this.logger.debug(`Cache HIT: ${finalKey}`);
        return of(cache);
      }

      this.logger.debug(`Cache MISS: ${finalKey}`);

      // Exécution de la requête et mise en cache
      return next.handle().pipe(
        tap((response) => {
          if (response) {
            void this.redisService.set(finalKey, response, ttl);
            this.logger.debug(`Cache SET: ${finalKey}`);
          }
        }),
      );
    } catch (error) {
      this.logger.error(`Cache error: ${(error as Error).message}`);
      return next.handle();
    }
  }
}
