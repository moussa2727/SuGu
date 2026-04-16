// src/common/guards/throttle.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RedisService } from '../../cache/redis.service';
import type { CurrentUser } from '../../interfaces/current-user.interface';
import type { Request } from 'express';

export const THROTTLE_KEY = 'throttle';
export interface ThrottleOptions {
  limit: number;
  ttl: number;
}

@Injectable()
export class ThrottleGuard implements CanActivate {
  private readonly logger = new Logger(ThrottleGuard.name);

  constructor(
    private readonly redisService: RedisService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Récupération de la configuration du throttle
    const throttleOptions = this.reflector.get<ThrottleOptions>(
      THROTTLE_KEY,
      context.getHandler(),
    );

    // Pas de throttle si pas de configuration
    if (!throttleOptions) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user: CurrentUser }>();
    const user = request.user;
    const ip =
      request.ip ||
      (request.connection as { remoteAddress?: string }).remoteAddress;
    const endpoint =
      (request.route as { path?: string } | undefined)?.path || request.url;

    // Clé unique par utilisateur ou IP
    const identifier = user?.id || ip;
    const key = `throttle:${endpoint}:${identifier}`;

    try {
      const current = await this.redisService.get<{
        count: number;
        expiresAt: number;
      }>(key);
      const now = Date.now();

      if (!current) {
        // Première requête
        await this.redisService.set(
          key,
          {
            count: 1,
            expiresAt: now + throttleOptions.ttl * 1000,
          },
          throttleOptions.ttl,
        );
        return true;
      }

      // Vérification expiration
      if (now > current.expiresAt) {
        await this.redisService.set(
          key,
          {
            count: 1,
            expiresAt: now + throttleOptions.ttl * 1000,
          },
          throttleOptions.ttl,
        );
        return true;
      }

      // Incrémentation du compteur
      current.count++;

      if (current.count > throttleOptions.limit) {
        const timeLeft = Math.ceil((current.expiresAt - now) / 1000);
        this.logger.warn(
          `Rate limit exceeded for ${identifier} on ${endpoint}`,
        );

        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: `Trop de requêtes. Veuillez réessayer dans ${timeLeft} secondes.`,
            error: 'Too Many Requests',
            retryAfter: timeLeft,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      await this.redisService.set(
        key,
        current,
        Math.ceil((current.expiresAt - now) / 1000),
      );
      return true;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Throttle error: ${(error as Error).message}`);
      return true;
    }
  }
}
