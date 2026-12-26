import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loginAction } from '../lib/actions/auth';
import { clearRateLimitStore } from '../lib/security/rate-limit';

const mockServerSupabase = {
  auth: {
    signInWithPassword: vi.fn(),
  },
  from: vi.fn(),
};

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() => Promise.resolve(mockServerSupabase)),
  getAdminSupabase: vi.fn(),
}));

describe('Unified Login Action & Role Routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearRateLimitStore();
  });

  it('rejects invalid email formats', async () => {
    const formData = new FormData();
    formData.set('email', 'not-an-email');
    formData.set('password', 'password123');

    const result = await loginAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.fieldErrors?.email).toBeDefined();
    expect(mockServerSupabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('handles Supabase authentication errors', async () => {
    mockServerSupabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: new Error('Invalid login credentials'),
    });

    const formData = new FormData();
    formData.set('email', 'user@example.com');
    formData.set('password', 'wrongPassword');

    const result = await loginAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Invalid login credentials');
  });

  it('redirects admin users to /admin', async () => {
    mockServerSupabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'admin-uuid-1', email: 'admin@example.com' } },
      error: null,
    });

    mockServerSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: [{ role: 'admin' }],
          error: null,
        }),
      }),
    });

    const formData = new FormData();
    formData.set('email', 'admin@example.com');
    formData.set('password', 'secureAdminPass123');

    const result = await loginAction(null, formData);
    expect(result.success).toBe(true);
    expect(result.redirectTo).toBe('/admin');
  });

  it('redirects team leaders to /leader', async () => {
    mockServerSupabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'leader-uuid-1', email: 'leader@example.com' } },
      error: null,
    });

    mockServerSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: [{ role: 'leader' }],
          error: null,
        }),
      }),
    });

    const formData = new FormData();
    formData.set('email', 'leader@example.com');
    formData.set('password', 'secureLeaderPass123');

    const result = await loginAction(null, formData);
    expect(result.success).toBe(true);
    expect(result.redirectTo).toBe('/leader');
  });

  it('rejects login when Cloudflare Turnstile token verification fails', async () => {
    const formData = new FormData();
    formData.set('email', 'user@example.com');
    formData.set('password', 'password123');
    formData.set('turnstileToken', 'mock-fail-token');

    const result = await loginAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Security verification (CAPTCHA) failed');
    expect(mockServerSupabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('allows login with valid Cloudflare Turnstile token', async () => {
    mockServerSupabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'admin-uuid-1', email: 'admin@example.com' } },
      error: null,
    });

    mockServerSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: [{ role: 'admin' }],
          error: null,
        }),
      }),
    });

    const formData = new FormData();
    formData.set('email', 'admin@example.com');
    formData.set('password', 'secureAdminPass123');
    formData.set('turnstileToken', 'mock-turnstile-token');

    const result = await loginAction(null, formData);
    expect(result.success).toBe(true);
    expect(result.redirectTo).toBe('/admin');
  });
});
