// ==================== FILE: cache/cache.module.ts ====================
import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service';
import { RedisSessionService } from './redis-session.service';
import { CircuitBreakerService } from './circuit-breaker.service';
import { CacheWarmingService } from './cache-warming.service';
import { CacheController } from './cache.controller';

@Global()
@Module({
  providers: [
    RedisService,
    RedisSessionService,
    CircuitBreakerService,
    CacheWarmingService,
  ],
  controllers: [CacheController],
  exports: [
    RedisService,
    RedisSessionService,
    CircuitBreakerService,
    CacheWarmingService,
  ],
})
export class CacheModule {}
