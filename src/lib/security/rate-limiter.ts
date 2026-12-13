export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface RateLimitEntry {
  timestamps: number[];
}

export interface RateLimiterOptions {
  maxRequestsPerMinute: number;
  maxRequestsPerHour: number;
}

const DEFAULT_RATE_LIMIT_OPTIONS: RateLimiterOptions = {
  maxRequestsPerMinute: 10,
  maxRequestsPerHour: 30,
};

const ONE_MINUTE_MS = 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

export class InMemoryIpRateLimiter {
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly options: RateLimiterOptions;

  constructor(options: Partial<RateLimiterOptions> = {}) {
    this.options = { ...DEFAULT_RATE_LIMIT_OPTIONS, ...options };
  }

  check(ipKey: string, nowMs = Date.now()): RateLimitResult {
    const key = ipKey.trim() || "unknown";
    const entry = this.store.get(key) ?? { timestamps: [] };

    // Prune timestamps older than 1 hour
    const recentHour = entry.timestamps.filter((ts) => nowMs - ts < ONE_HOUR_MS);
    const recentMinute = recentHour.filter((ts) => nowMs - ts < ONE_MINUTE_MS);

    if (recentMinute.length >= this.options.maxRequestsPerMinute) {
      const oldestInMinute = recentMinute[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestInMinute + ONE_MINUTE_MS - nowMs) / 1000)
      );
      this.store.set(key, { timestamps: recentHour });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    if (recentHour.length >= this.options.maxRequestsPerHour) {
      const oldestInHour = recentHour[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestInHour + ONE_HOUR_MS - nowMs) / 1000)
      );
      this.store.set(key, { timestamps: recentHour });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    recentHour.push(nowMs);
    this.store.set(key, { timestamps: recentHour });

    const remainingMinute =
      this.options.maxRequestsPerMinute - (recentMinute.length + 1);
    const remainingHour =
      this.options.maxRequestsPerHour - recentHour.length;

    return {
      allowed: true,
      remaining: Math.max(0, Math.min(remainingMinute, remainingHour)),
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.store.clear();
  }
}

export function getClientIpFromHeaders(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "local-client";
}

export const extractWorkloadsRateLimiter = new InMemoryIpRateLimiter();
