import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  checkRateLimit,
  checkRateLimitAsync,
  getClientIpFromHeaders,
  clearRateLimitStore,
  RATE_LIMIT_CONFIGS,
} from '../../lib/security/rate-limit';

describe('Rate Limiting & Abuse Prevention', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    clearRateLimitStore();
    vi.restoreAllMocks();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.TRUST_PROXY_HEADERS;
    delete process.env.RATE_LIMIT_FAIL_CLOSED;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  describe('checkRateLimit (bounded memory fallback)', () => {
    it('allows initial requests and decreases remaining tokens', () => {
      const key = 'test-ip-1';
      const limit = 5;
      const windowMs = 60000;

      const res1 = checkRateLimit(key, limit, windowMs);
      expect(res1.success).toBe(true);
      expect(res1.remaining).toBe(4);
      expect(res1.retryAfterSeconds).toBe(0);
      expect(res1.backend).toBe('memory');

      const res2 = checkRateLimit(key, limit, windowMs);
      expect(res2.success).toBe(true);
      expect(res2.remaining).toBe(3);
    });

    it('blocks the (limit + 1)th request and returns retryAfterSeconds', () => {
      const key = 'test-ip-2';
      const limit = 3;
      const windowMs = 60000;

      for (let i = 0; i < limit; i++) {
        expect(checkRateLimit(key, limit, windowMs).success).toBe(true);
      }

      const blocked = checkRateLimit(key, limit, windowMs);
      expect(blocked.success).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
      expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);
    });

    it('enforces registration limit: 6th attempt within 10 minutes is blocked', () => {
      const ip = '198.51.100.42';
      const { limit, windowMs } = RATE_LIMIT_CONFIGS.REGISTRATION;

      for (let i = 0; i < limit; i++) {
        expect(checkRateLimit(`register:${ip}`, limit, windowMs).success).toBe(true);
      }

      const sixth = checkRateLimit(`register:${ip}`, limit, windowMs);
      expect(sixth.success).toBe(false);
      expect(sixth.retryAfterSeconds).toBeGreaterThan(0);
    });
  });

  describe('checkRateLimitAsync (Upstash Redis REST edge backend)', () => {
    it('uses Upstash Redis pipeline when configured and allows under-limit requests', async () => {
      process.env.UPSTASH_REDIS_REST_URL = 'https://example-redis.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify([{ result: 2 }, { result: 1 }, { result: 45000 }]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
      vi.stubGlobal('fetch', fetchMock);

      const res = await checkRateLimitAsync('login:203.0.113.10', 10, 300000);
      expect(res.success).toBe(true);
      expect(res.remaining).toBe(8);
      expect(res.backend).toBe('upstash-redis');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('blocks requests when Upstash count exceeds limit', async () => {
      process.env.UPSTASH_REDIS_REST_URL = 'https://example-redis.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify([{ result: 6 }, { result: 0 }, { result: 12000 }]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        )
      );

      const res = await checkRateLimitAsync('register:203.0.113.10', 5, 600000);
      expect(res.success).toBe(false);
      expect(res.remaining).toBe(0);
      expect(res.retryAfterSeconds).toBe(12);
      expect(res.backend).toBe('upstash-redis');
    });

    it('fails closed on Upstash error when RATE_LIMIT_FAIL_CLOSED=true', async () => {
      process.env.UPSTASH_REDIS_REST_URL = 'https://example-redis.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
      process.env.RATE_LIMIT_FAIL_CLOSED = 'true';

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')));

      const res = await checkRateLimitAsync('login:203.0.113.10', 10, 300000);
      expect(res.success).toBe(false);
      expect(res.backend).toBe('upstash-redis');
      expect(res.retryAfterSeconds).toBe(30);
      consoleSpy.mockRestore();
    });

    it('falls back to memory store when Upstash is not configured', async () => {
      const res = await checkRateLimitAsync('login:198.51.100.7', 5, 60000);
      expect(res.success).toBe(true);
      expect(res.backend).toBe('memory');
    });
  });

  describe('getClientIpFromHeaders (spoofing protection)', () => {
    it('prioritizes valid cf-connecting-ip header from Cloudflare', () => {
      const headers = new Headers({
        'cf-connecting-ip': '203.0.113.195',
        'x-forwarded-for': '198.51.100.1, 10.0.0.1',
      });
      expect(getClientIpFromHeaders(headers)).toBe('203.0.113.195');
    });

    it('ignores spoofable x-forwarded-for and x-real-ip unless TRUST_PROXY_HEADERS=true', () => {
      const headers = new Headers({
        'x-forwarded-for': '198.51.100.25, 10.0.0.2',
        'x-real-ip': '192.0.2.10',
      });
      expect(getClientIpFromHeaders(headers)).toBe('127.0.0.1');
    });

    it('parses first valid IP from x-forwarded-for when TRUST_PROXY_HEADERS=true', () => {
      process.env.TRUST_PROXY_HEADERS = 'true';
      const headers = new Headers({
        'x-forwarded-for': '198.51.100.25, 10.0.0.2, 172.16.0.1',
      });
      expect(getClientIpFromHeaders(headers)).toBe('198.51.100.25');
    });

    it('falls back to x-real-ip when TRUST_PROXY_HEADERS=true', () => {
      process.env.TRUST_PROXY_HEADERS = 'true';
      const headers = new Headers({
        'x-real-ip': '192.0.2.10',
      });
      expect(getClientIpFromHeaders(headers)).toBe('192.0.2.10');
    });

    it('rejects malformed header payloads', () => {
      const headers = new Headers({
        'cf-connecting-ip': 'not-an-ip; DROP TABLE teams;',
      });
      expect(getClientIpFromHeaders(headers)).toBe('127.0.0.1');
    });
  });
});
