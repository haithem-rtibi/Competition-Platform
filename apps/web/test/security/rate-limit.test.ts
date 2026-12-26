import { describe, it, expect, beforeEach } from 'vitest';
import {
  checkRateLimit,
  getClientIpFromHeaders,
  clearRateLimitStore,
  RATE_LIMIT_CONFIGS,
} from '../../lib/security/rate-limit';

describe('Rate Limiting & Abuse Prevention', () => {
  beforeEach(() => {
    clearRateLimitStore();
  });

  describe('checkRateLimit', () => {
    it('allows initial requests and decreases remaining tokens', () => {
      const key = 'test-ip-1';
      const limit = 5;
      const windowMs = 60000;

      const res1 = checkRateLimit(key, limit, windowMs);
      expect(res1.success).toBe(true);
      expect(res1.remaining).toBe(4);
      expect(res1.retryAfterSeconds).toBe(0);

      const res2 = checkRateLimit(key, limit, windowMs);
      expect(res2.success).toBe(true);
      expect(res2.remaining).toBe(3);
    });

    it('blocks the (limit + 1)th request and returns retryAfterSeconds', () => {
      const key = 'test-ip-2';
      const limit = 3;
      const windowMs = 60000;

      for (let i = 0; i < limit; i++) {
        const allowed = checkRateLimit(key, limit, windowMs);
        expect(allowed.success).toBe(true);
      }

      // 4th request must be blocked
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
        const res = checkRateLimit(`register:${ip}`, limit, windowMs);
        expect(res.success).toBe(true);
      }

      // 6th attempt
      const sixth = checkRateLimit(`register:${ip}`, limit, windowMs);
      expect(sixth.success).toBe(false);
      expect(sixth.retryAfterSeconds).toBeGreaterThan(0);
    });
  });

  describe('getClientIpFromHeaders', () => {
    it('prioritizes cf-connecting-ip header from Cloudflare', () => {
      const headers = new Headers({
        'cf-connecting-ip': '203.0.113.195',
        'x-forwarded-for': '198.51.100.1, 10.0.0.1',
      });
      expect(getClientIpFromHeaders(headers)).toBe('203.0.113.195');
    });

    it('parses first client IP from x-forwarded-for chain', () => {
      const headers = new Headers({
        'x-forwarded-for': '198.51.100.25, 10.0.0.2, 172.16.0.1',
      });
      expect(getClientIpFromHeaders(headers)).toBe('198.51.100.25');
    });

    it('falls back to x-real-ip when available', () => {
      const headers = new Headers({
        'x-real-ip': '192.0.2.10',
      });
      expect(getClientIpFromHeaders(headers)).toBe('192.0.2.10');
    });

    it('falls back to 127.0.0.1 when no proxy headers exist', () => {
      const headers = new Headers({});
      expect(getClientIpFromHeaders(headers)).toBe('127.0.0.1');
    });
  });
});
