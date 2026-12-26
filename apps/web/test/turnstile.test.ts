import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { verifyTurnstileToken } from '../lib/turnstile';

describe('Turnstile Token Verification', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('rejects empty or missing tokens immediately', async () => {
    const emptyResult = await verifyTurnstileToken('');
    expect(emptyResult.success).toBe(false);
    expect(emptyResult.errorCodes).toContain('missing-input-response');

    const undefinedResult = await verifyTurnstileToken(undefined);
    expect(undefinedResult.success).toBe(false);
    expect(undefinedResult.errorCodes).toContain('missing-input-response');
  });

  it('accepts mock-turnstile-token in development/test', async () => {
    const result = await verifyTurnstileToken('mock-turnstile-token');
    expect(result.success).toBe(true);
  });

  it('rejects mock-fail-token in development/test', async () => {
    const result = await verifyTurnstileToken('mock-fail-token');
    expect(result.success).toBe(false);
    expect(result.errorCodes).toContain('invalid-input-response');
  });

  it('does NOT accept dummy pass tokens in production (CAPTCHA bypass regression)', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    process.env.TURNSTILE_SECRET_KEY = '0x4AAAAAAtestsecret';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false, 'error-codes': ['invalid-input-response'] }),
    });
    vi.stubGlobal('fetch', mockFetch);

    for (const token of ['mock-turnstile-token', '1x00000000000000000000AA']) {
      const result = await verifyTurnstileToken(token);
      expect(result.success).toBe(false);
    }
    // Verification must have gone through Cloudflare, not the local shortcut
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('verifies token via Cloudflare API when secret key is provided', async () => {
    process.env.TURNSTILE_SECRET_KEY = '0x4AAAAAAtestsecret';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        'error-codes': [],
        challenge_ts: '2026-10-07T12:00:00Z',
        hostname: 'competition.example.com',
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await verifyTurnstileToken('valid-user-token-123', '127.0.0.1');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(true);
    expect(result.hostname).toBe('competition.example.com');
  });

  it('handles Cloudflare API rejection correctly', async () => {
    process.env.TURNSTILE_SECRET_KEY = '0x4AAAAAAtestsecret';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: false,
        'error-codes': ['timeout-or-duplicate'],
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await verifyTurnstileToken('expired-user-token-123');

    expect(result.success).toBe(false);
    expect(result.errorCodes).toContain('timeout-or-duplicate');
  });

  it('handles network exceptions gracefully without throwing', async () => {
    process.env.TURNSTILE_SECRET_KEY = '0x4AAAAAAtestsecret';

    const mockFetch = vi.fn().mockRejectedValue(new Error('Network unreachable'));
    vi.stubGlobal('fetch', mockFetch);

    const result = await verifyTurnstileToken('valid-user-token-123');

    expect(result.success).toBe(false);
    expect(result.errorCodes).toContain('internal-verification-error');
  });
});
