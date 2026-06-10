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
import type { CurrentUser } from '@/interfaces/current-user.interface';
import type { Request } from 'express';

export const THROTTLE_KEY = 'throttle';
export interface ThrottleOptions {
  limit: number;
  ttl: number;
}

interface ThrottleRecord {
  count: number;
  expiresAt: number;
}

@Injectable()
export class ThrottleGuard implements CanActivate {
  private readonly logger = new Logger(ThrottleGuard.name);
  private readonly storage = new Map<string, ThrottleRecord>();
  private readonly cleanupInterval: NodeJS.Timeout;

  constructor(private readonly reflector: Reflector) {
    // Nettoyage automatique des entrées expirées toutes les 5 minutes
    this.cleanupInterval = setInterval(
      () => this.cleanupExpired(),
      5 * 60 * 1000,
    );
  }

  private cleanupExpired(): void {
    const now = Date.now();
    let deletedCount = 0;

    for (const [key, record] of this.storage.entries()) {
      if (now > record.expiresAt) {
        this.storage.delete(key);
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      this.logger.debug(
        `Nettoyage throttle: ${deletedCount} entrées expirées supprimées`,
      );
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const throttleOptions = this.reflector.get<ThrottleOptions>(
      THROTTLE_KEY,
      context.getHandler(),
    );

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

    const identifier = user?.id || ip || 'anonymous';
    const key = `throttle:${endpoint}:${identifier}`;
    const now = Date.now();

    try {
      const current = this.storage.get(key);

      if (!current) {
        this.storage.set(key, {
          count: 1,
          expiresAt: now + throttleOptions.ttl * 1000,
        });
        return true;
      }

      if (now > current.expiresAt) {
        this.storage.set(key, {
          count: 1,
          expiresAt: now + throttleOptions.ttl * 1000,
        });
        return true;
      }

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

      this.storage.set(key, current);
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
