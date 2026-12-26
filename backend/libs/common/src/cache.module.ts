import { Global, Injectable, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function normalizePagination(page?: number | string, limit?: number | string, maxLimit = 50) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(maxLimit, Math.max(1, Number(limit) || 12));
  const skip = (safePage - 1) * safeLimit;
  return { page: safePage, limit: safeLimit, skip };
}

export function buildPaginatedResult<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

@Injectable()
export class RedisCacheService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheService.name);
  private redis: Redis | null = null;
  private redisReady = false;
  private readonly memoryFallback = new Map<string, { value: string; expiresAt: number }>();

  constructor() {
    try {
      this.redis = new Redis({
        host: process.env.REDIS_HOST || '127.0.0.1',
        port: Number(process.env.REDIS_PORT || 6379),
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null,
      });
      this.redis.on('ready', () => {
        this.redisReady = true;
      });
      this.redis.on('error', () => {
        this.redisReady = false;
      });
      this.redis.connect().catch(() => {
        this.redisReady = false;
      });
    } catch {
      this.redis = null;
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit().catch(() => {});
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.redis && this.redisReady) {
      try {
        const raw = await this.redis.get(key);
        if (raw) return JSON.parse(raw) as T;
      } catch {
        // Fallback to memory cache
      }
    }
    const mem = this.memoryFallback.get(key);
    if (mem && mem.expiresAt > Date.now()) {
      return JSON.parse(mem.value) as T;
    }
    if (mem) this.memoryFallback.delete(key);
    return null;
  }

  async set(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    const serialized = JSON.stringify(value);
    this.memoryFallback.set(key, {
      value: serialized,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    if (this.redis && this.redisReady) {
      try {
        await this.redis.set(key, serialized, 'EX', ttlSeconds);
      } catch {
        // Ignore transient Redis write failure
      }
    }
  }

  async getOrSet<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }
    const fresh = await loader();
    await this.set(key, fresh, ttlSeconds);
    return fresh;
  }

  async invalidatePrefix(prefix: string): Promise<void> {
    for (const k of Array.from(this.memoryFallback.keys())) {
      if (k.startsWith(prefix)) {
        this.memoryFallback.delete(k);
      }
    }
    if (this.redis && this.redisReady) {
      try {
        const keys = await this.redis.keys(`${prefix}*`);
        if (keys.length > 0) {
          await this.redis.del(...keys);
        }
      } catch (err: any) {
        this.logger.debug(`Cache prefix invalidation skipped: ${err?.message}`);
      }
    }
  }
}

@Global()
@Module({
  providers: [RedisCacheService],
  exports: [RedisCacheService],
})
export class RedisCacheModule {}
