type RateLimitConfig = {
  intervalMs: number;
  maxRequests: number;
  maxEntries?: number;
};

type ClientRecord = {
  count: number;
  resetAt: number;
};

export class MemoryRateLimiter {
  private cache = new Map<string, ClientRecord>();
  private intervalMs: number;
  private maxRequests: number;
  private maxEntries: number;

  constructor({ intervalMs, maxRequests, maxEntries = 10_000 }: RateLimitConfig) {
    this.intervalMs = intervalMs;
    this.maxRequests = maxRequests;
    this.maxEntries = maxEntries;
    if (typeof setInterval !== "undefined") {
      setInterval(() => this.cleanup(), 5 * 60 * 1000).unref?.();
    }
  }

  public check(identifier: string): {
    success: boolean;
    limit: number;
    remaining: number;
    resetInSeconds: number;
  } {
    const now = Date.now();
    const record = this.cache.get(identifier);

    if (!record || now > record.resetAt) {
      if (this.cache.size >= this.maxEntries) {
        this.cleanup();
        if (this.cache.size >= this.maxEntries) {
          const oldestKey = this.cache.keys().next().value;
          if (oldestKey !== undefined) this.cache.delete(oldestKey);
        }
      }

      this.cache.set(identifier, {
        count: 1,
        resetAt: now + this.intervalMs,
      });
      return {
        success: true,
        limit: this.maxRequests,
        remaining: this.maxRequests - 1,
        resetInSeconds: Math.ceil(this.intervalMs / 1000),
      };
    }

    if (record.count >= this.maxRequests) {
      return {
        success: false,
        limit: this.maxRequests,
        remaining: 0,
        resetInSeconds: Math.ceil((record.resetAt - now) / 1000),
      };
    }

    record.count += 1;
    return {
      success: true,
      limit: this.maxRequests,
      remaining: this.maxRequests - record.count,
      resetInSeconds: Math.ceil((record.resetAt - now) / 1000),
    };
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.cache.entries()) {
      if (now > record.resetAt) {
        this.cache.delete(key);
      }
    }
  }
}

const globalForRateLimit = globalThis as unknown as {
  authLimiter?: MemoryRateLimiter;
  mutationLimiter?: MemoryRateLimiter;
};

export const authLimiter =
  globalForRateLimit.authLimiter ??
  new MemoryRateLimiter({ intervalMs: 60 * 1000, maxRequests: 5 });

export const mutationLimiter =
  globalForRateLimit.mutationLimiter ??
  new MemoryRateLimiter({ intervalMs: 10 * 1000, maxRequests: 10 });

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.authLimiter = authLimiter;
  globalForRateLimit.mutationLimiter = mutationLimiter;
}
