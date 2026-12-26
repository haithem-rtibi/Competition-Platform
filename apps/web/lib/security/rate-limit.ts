import { headers } from 'next/headers';

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetTime: number;
  retryAfterSeconds: number;
  limit: number;
}

interface RateLimitBucket {
  count: number;
  resetTime: number;
}

// In-memory sliding window store
const rateLimitStore = new Map<string, RateLimitBucket>();

// Interval cleanup to prevent unbounded memory usage (every 5 minutes)
let cleanupInterval: ReturnType<typeof setInterval> | null = null;

function ensureCleanup() {
  if (cleanupInterval === null && typeof setInterval !== 'undefined') {
    cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, bucket] of rateLimitStore.entries()) {
        if (now > bucket.resetTime) {
          rateLimitStore.delete(key);
        }
      }
    }, 5 * 60 * 1000);
    // Unref timer if running in Node.js to allow graceful exit
    if (typeof cleanupInterval === 'object' && 'unref' in cleanupInterval) {
      cleanupInterval.unref();
    }
  }
}

/**
 * Standard rate limiting configurations (Phase 06 §3)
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

/**
 * Check rate limit for an action identifier (e.g. IP address or teamId).
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  ensureCleanup();
  const now = Date.now();
  const bucket = rateLimitStore.get(key);

  if (!bucket || now >= bucket.resetTime) {
    // New or expired window
    const resetTime = now + windowMs;
    rateLimitStore.set(key, { count: 1, resetTime });
    return {
      success: true,
      remaining: limit - 1,
      resetTime,
      retryAfterSeconds: 0,
      limit,
    };
  }

  // Active window
  if (bucket.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetTime - now) / 1000));
    return {
      success: false,
      remaining: 0,
      resetTime: bucket.resetTime,
      retryAfterSeconds,
      limit,
    };
  }

  bucket.count += 1;
  return {
    success: true,
    remaining: limit - bucket.count,
    resetTime: bucket.resetTime,
    retryAfterSeconds: 0,
    limit,
  };
}

/**
 * Extract client IP from request headers.
 */
export function getClientIpFromHeaders(requestHeaders: Headers): string {
  // Cloudflare Connecting IP header
  const cfIp = requestHeaders.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();

  // Standard X-Forwarded-For header (first entry is real client)
  const xForwardedFor = requestHeaders.get('x-forwarded-for');
  if (xForwardedFor) {
    const ips = xForwardedFor.split(',');
    if (ips.length > 0 && ips[0].trim()) {
      return ips[0].trim();
    }
  }

  // X-Real-IP header
  const xRealIp = requestHeaders.get('x-real-ip');
  if (xRealIp) return xRealIp.trim();

  // Fallback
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
 * Reset rate limit store (used in automated tests).
 */
export function clearRateLimitStore(): void {
  rateLimitStore.clear();
}
