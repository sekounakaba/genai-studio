import Redis from "ioredis";

// ─── Rate Limiter ───────────────────────────────────────────────────────
// Redis-backed sliding window rate limiter for API protection.
// Supports per-user and per-IP rate limiting with configurable windows.
// © 2024 Sekouna KABA - DataSphere Innovation

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: Date;
  retryAfter?: number;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30,
};

export class RateLimiter {
  private redis: Redis | null = null;
  private config: RateLimitConfig;

  constructor(config: Partial<RateLimitConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };

    if (process.env.REDIS_URL) {
      try {
        this.redis = new Redis(process.env.REDIS_URL, {
          maxRetriesPerRequest: 3,
          retryStrategy: (times) => Math.min(times * 50, 2000),
          lazyConnect: true,
        });
      } catch (error) {
        console.warn("[RateLimiter] Failed to connect to Redis, using in-memory fallback");
      }
    }
  }

  async check(identifier: string): Promise<RateLimitResult> {
    if (this.redis) {
      return this.checkRedis(identifier);
    }
    return this.checkInMemory(identifier);
  }

  private async checkRedis(identifier: string): Promise<RateLimitResult> {
    const key = `ratelimit:${identifier}`;
    const windowStart = Date.now() - this.config.windowMs;

    try {
      // Remove old entries and add new one
      const multi = this.redis!.multi();
      multi.zremrangebyscore(key, 0, windowStart);
      multi.zadd(key, Date.now(), `${Date.now()}-${Math.random()}`);
      multi.zcard(key);
      multi.pexpire(key, this.config.windowMs);
      const results = await multi.exec();

      const currentCount = results?.[2]?.[1] as number || 0;
      const remaining = Math.max(0, this.config.maxRequests - currentCount);
      const allowed = currentCount <= this.config.maxRequests;

      return {
        allowed,
        remaining,
        resetTime: new Date(Date.now() + this.config.windowMs),
        retryAfter: !allowed ? Math.ceil(this.config.windowMs / 1000) : undefined,
      };
    } catch (error) {
      console.warn("[RateLimiter] Redis error, using in-memory fallback");
      return this.checkInMemory(identifier);
    }
  }

  // Simple in-memory fallback
  private memoryStore: Map<string, { count: number; resetTime: number }> = new Map();

  private checkInMemory(identifier: string): RateLimitResult {
    const now = Date.now();
    const entry = this.memoryStore.get(identifier);

    if (!entry || now > entry.resetTime) {
      this.memoryStore.set(identifier, {
        count: 1,
        resetTime: now + this.config.windowMs,
      });
      return {
        allowed: true,
        remaining: this.config.maxRequests - 1,
        resetTime: new Date(now + this.config.windowMs),
      };
    }

    entry.count++;
    this.memoryStore.set(identifier, entry);

    const allowed = entry.count <= this.config.maxRequests;
    const remaining = Math.max(0, this.config.maxRequests - entry.count);

    return {
      allowed,
      remaining,
      resetTime: new Date(entry.resetTime),
      retryAfter: !allowed ? Math.ceil((entry.resetTime - now) / 1000) : undefined,
    };
  }
}

// Subscription-based rate limits
export const RATE_LIMITS = {
  FREE: { windowMs: 60 * 1000, maxRequests: 10 },
  PRO: { windowMs: 60 * 1000, maxRequests: 60 },
  ENTERPRISE: { windowMs: 60 * 1000, maxRequests: 300 },
} as const;
