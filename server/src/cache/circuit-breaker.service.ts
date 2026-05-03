// ==================== FILE: cache/circuit-breaker.service.ts ====================
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RedisService } from './redis.service';

export interface CircuitState {
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  failures: number;
  lastFailureTime: number;
  nextAttemptTime: number;
}

@Injectable()
export class CircuitBreakerService implements OnModuleInit {
  private readonly logger = new Logger(CircuitBreakerService.name);
  private readonly states = new Map<string, CircuitState>();
  private readonly opts = {
    timeout: 5000,
    maxFailures: 5,
    resetTimeout: 60000,
  };

  constructor(private readonly redis: RedisService) {}

  async onModuleInit() {
    const keys = await this.redis.getClient().keys('circuit:*');
    for (const key of keys) {
      const state = await this.redis.get<CircuitState>(key);
      if (state) {
        const circuitKey = key.replace('circuit:', '');
        this.states.set(circuitKey, state);
      }
    }
    this.logger.log(
      `Chargé ${this.states.size} états de circuits depuis Redis`,
    );
  }

  async execute<T>(
    key: string,
    fn: () => Promise<T>,
    fallback?: () => Promise<T>,
  ): Promise<T> {
    const state = this.getState(key);

    if (state.state === 'OPEN' && Date.now() < state.nextAttemptTime) {
      this.logger.warn(`Circuit OPEN pour ${key}`);
      if (fallback) return await fallback();
      throw new Error(`Circuit breaker open for ${key}`);
    }

    if (state.state === 'OPEN') {
      void this.setState(key, 'HALF_OPEN', state);
    }

    try {
      const result = await Promise.race([
        fn(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Timeout after ${this.opts.timeout}ms`)),
            this.opts.timeout,
          ),
        ),
      ]);

      if (state.state === 'HALF_OPEN') {
        await this.setState(key, 'CLOSED', state);
        this.logger.log(`Circuit ${key} rétabli (CLOSED)`);
      }

      this.resetFailures(key);
      return result;
    } catch (error) {
      state.failures++;
      state.lastFailureTime = Date.now();
      this.logger.error(
        `Échec ${key} (${state.failures}/${this.opts.maxFailures}): ${(error as Error).message}`,
      );

      if (state.failures >= this.opts.maxFailures) {
        await this.setState(key, 'OPEN', state);
        this.logger.warn(`Circuit OPEN pour ${key}`);
      }

      if (fallback) return await fallback();
      throw error;
    }
  }

  private getState(key: string): CircuitState {
    if (!this.states.has(key)) {
      this.states.set(key, {
        state: 'CLOSED',
        failures: 0,
        lastFailureTime: 0,
        nextAttemptTime: 0,
      });
    }
    return this.states.get(key)!;
  }

  private async setState(
    key: string,
    newState: CircuitState['state'],
    current: CircuitState,
  ): Promise<void> {
    current.state = newState;
    if (newState === 'OPEN') {
      current.nextAttemptTime = Date.now() + this.opts.resetTimeout;
    } else if (newState === 'CLOSED') {
      current.failures = 0;
      current.lastFailureTime = 0;
      current.nextAttemptTime = 0;
    }

    // Persister l'état dans Redis
    await this.redis.set(`circuit:${key}`, current, 3600);
  }

  private resetFailures(key: string): void {
    const state = this.getState(key);
    state.failures = 0;
    state.lastFailureTime = 0;
  }

  async forceClose(key: string): Promise<void> {
    await this.setState(key, 'CLOSED', this.getState(key));
    this.logger.log(`Circuit ${key} forcé en CLOSED`);
  }

  async forceOpen(key: string): Promise<void> {
    await this.setState(key, 'OPEN', this.getState(key));
    this.logger.warn(`Circuit ${key} forcé en OPEN`);
  }

  getStats(): {
    total: number;
    closed: number;
    open: number;
    halfOpen: number;
    healthy: number;
  } {
    const values = Array.from(this.states.values());
    const closed = values.filter((s) => s.state === 'CLOSED').length;
    const open = values.filter((s) => s.state === 'OPEN').length;
    const halfOpen = values.filter((s) => s.state === 'HALF_OPEN').length;
    return {
      total: values.length,
      closed,
      open,
      halfOpen,
      healthy: closed + halfOpen,
    };
  }

  getAllCircuits(): Array<CircuitState & { key: string }> {
    return Array.from(this.states.entries()).map(([key, state]) => ({
      key,
      ...state,
    }));
  }

  /**
   * Nettoyage des circuits inactifs (circuits fermés depuis longtemps)
   */
  cleanup(): void {
    const now = Date.now();
    const inactiveThreshold = 30 * 60 * 1000; // 30 minutes
    const toDelete: string[] = [];

    for (const [key, state] of this.states.entries()) {
      // Supprimer les circuits fermés sans activité depuis 30 minutes
      if (
        state.state === 'CLOSED' &&
        state.lastFailureTime === 0 &&
        now - (state.lastFailureTime || now) > inactiveThreshold
      ) {
        toDelete.push(key);
      }
    }

    // Supprimer les circuits inactifs
    for (const key of toDelete) {
      this.states.delete(key);
      this.logger.debug(`Circuit inactif supprimé: ${key}`);
    }

    if (toDelete.length > 0) {
      this.logger.log(`Nettoyage de ${toDelete.length} circuits inactifs`);
    }
  }
}
