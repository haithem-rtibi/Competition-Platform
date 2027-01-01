import { headers } from 'next/headers';

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetTime: number;
  retryAfterSeconds: number;
  limit: number;
  backend: 'upstash-redis' | 'memory';
}

interface RateLimitBucket {
  count: number;
  resetTime: number;
}

const MAX_MEMORY_BUCKETS = 1_000;
const REDIS_TIMEOUT_MS = 2_500;

// Local dev / test fallback store (edge-safe: zero setInterval timers, bounded lazy eviction)
const memoryStore = new Map<string, RateLimitBucket>();
let hasWarnedMissingRedis = false;

/**
 * Standard rate limiting configurations.
 */
export const RATE_LIMIT_CONFIGS = {
  REGISTRATION: {
    limit: 5,
    windowMs: 10 * 60 * 1000, // 10 minutes
    actionName: 'registration',
  },
  LOGIN: {
    limit: 10,
    windowMs: 5 * 60 * 1000, // 5 minutes
    actionName: 'sign-in',
  },
  SUBMISSION: {
    limit: 20,
    windowMs: 60 * 60 * 1000, // 1 hour
    actionName: 'project submission update',
  },
} as const;

function evictExpiredBuckets(now: number): void {
  if (memoryStore.size < MAX_MEMORY_BUCKETS) return;
  for (const [k, bucket] of memoryStore.entries()) {
    if (now >= bucket.resetTime) {
      memoryStore.delete(k);
    }
  }
  // Hard cap protection if all buckets are still active
  if (memoryStore.size >= MAX_MEMORY_BUCKETS) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey !== undefined) {
      memoryStore.delete(oldestKey);
    }
  }
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

/**
 * Distributed atomic rate limiter using Upstash Redis REST pipeline.
 * Works identically on Cloudflare Workers, Vercel Edge, and Node.js with zero TCP pools.
 */
async function checkUpstashRateLimit(
  config: { url: string; token: string },
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const redisKey = `rl:${key}`;
  const response = await fetch(`${config.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', redisKey],
      ['PEXPIRE', redisKey, String(windowMs), 'NX'],
      ['PTTL', redisKey],
    ]),
    signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Upstash Redis responded with HTTP ${response.status}`);
  }

  const results = (await response.json()) as Array<{ result?: number; error?: string }>;
  const count = Number(results[0]?.result ?? 0);
  const ttlMs = Number(results[2]?.result ?? windowMs);
  const safeTtlMs = ttlMs > 0 ? ttlMs : windowMs;
  const resetTime = Date.now() + safeTtlMs;

  if (count > limit) {
    return {
      success: false,
      remaining: 0,
      resetTime,
      retryAfterSeconds: Math.max(1, Math.ceil(safeTtlMs / 1000)),
      limit,
      backend: 'upstash-redis',
    };
  }

  return {
    success: true,
    remaining: Math.max(0, limit - count),
    resetTime,
    retryAfterSeconds: 0,
    limit,
    backend: 'upstash-redis',
  };
}

/**
 * Bounded, timer-free in-memory rate limit fallback for local development and tests.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const bucket = memoryStore.get(key);

  if (!bucket || now >= bucket.resetTime) {
    evictExpiredBuckets(now);
    const resetTime = now + windowMs;
    memoryStore.set(key, { count: 1, resetTime });
    return {
      success: true,
      remaining: Math.max(0, limit - 1),
      resetTime,
      retryAfterSeconds: 0,
      limit,
      backend: 'memory',
    };
  }

  if (bucket.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetTime - now) / 1000));
    return {
      success: false,
      remaining: 0,
      resetTime: bucket.resetTime,
      retryAfterSeconds,
      limit,
      backend: 'memory',
    };
  }

  bucket.count += 1;
  return {
    success: true,
    remaining: Math.max(0, limit - bucket.count),
    resetTime: bucket.resetTime,
    retryAfterSeconds: 0,
    limit,
    backend: 'memory',
  };
}

/**
 * Primary edge-safe rate limit entrypoint.
 * Uses Upstash Redis REST when configured; falls back to bounded memory store in dev/test
 * (and emits a single warning in production so missing Redis config is never silent).
 * Set RATE_LIMIT_FAIL_CLOSED=true to reject requests when the Redis backend errors out.
 */
export async function checkRateLimitAsync(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const upstash = getUpstashConfig();

  if (upstash) {
    try {
      return await checkUpstashRateLimit(upstash, key, limit, windowMs);
    } catch (err) {
      console.error('[RateLimit] Distributed Upstash backend error:', err);
      if (process.env.RATE_LIMIT_FAIL_CLOSED === 'true') {
        const retryAfterSeconds = 30;
        return {
          success: false,
          remaining: 0,
          resetTime: Date.now() + retryAfterSeconds * 1000,
          retryAfterSeconds,
          limit,
          backend: 'upstash-redis',
        };
      }
      return checkRateLimit(key, limit, windowMs);
    }
  }

  if (process.env.NODE_ENV === 'production' && !hasWarnedMissingRedis) {
    hasWarnedMissingRedis = true;
    console.warn(
      '[RateLimit] UPSTASH_REDIS_REST_URL/TOKEN not set — falling back to per-isolate memory store. ' +
        'Configure Upstash Redis for distributed enforcement on Cloudflare Workers / serverless deployments.'
    );
  }

  return checkRateLimit(key, limit, windowMs);
}

const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const IPV6_REGEX = /^[0-9a-fA-F:]{2,39}$/;

function parseValidIp(value: string | null): string | null {
  if (!value) return null;
  const candidate = value.trim();
  if (!candidate || candidate.length > 45) return null;
  if (IPV4_REGEX.test(candidate)) return candidate;
  if (candidate.includes(':') && IPV6_REGEX.test(candidate)) return candidate;
  return null;
}

/**
 * Extract client IP strictly from trusted edge headers.
 * - Always trusts `cf-connecting-ip` (injected by Cloudflare edge).
 * - Only trusts `x-forwarded-for` / `x-real-ip` when `TRUST_PROXY_HEADERS=true`
 *   to prevent trivial client header spoofing.
 */
export function getClientIpFromHeaders(requestHeaders: Headers): string {
  const cfIp = parseValidIp(requestHeaders.get('cf-connecting-ip'));
  if (cfIp) return cfIp;

  if (process.env.TRUST_PROXY_HEADERS === 'true') {
    const xForwardedFor = requestHeaders.get('x-forwarded-for');
    if (xForwardedFor) {
      const firstEntry = xForwardedFor.split(',')[0] ?? null;
      const forwardedIp = parseValidIp(firstEntry);
      if (forwardedIp) return forwardedIp;
    }

    const xRealIp = parseValidIp(requestHeaders.get('x-real-ip'));
    if (xRealIp) return xRealIp;
  }

  return '127.0.0.1';
}

/**
 * Async helper to retrieve the client IP in Next.js Server Actions or Route Handlers.
 */
export async function getClientIp(): Promise<string> {
  try {
    const reqHeaders = await headers();
    return getClientIpFromHeaders(reqHeaders);
  } catch {
    return '127.0.0.1';
  }
}

/**
 * Reset rate limit memory store and warning flag (used in automated tests).
 */
export function clearRateLimitStore(): void {
  memoryStore.clear();
  hasWarnedMissingRedis = false;
}
