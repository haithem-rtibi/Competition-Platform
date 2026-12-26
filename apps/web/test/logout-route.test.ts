import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/auth/logout/route';

const mockSignOut = vi.fn();

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() =>
    Promise.resolve({
      auth: {
        signOut: mockSignOut,
      },
    })
  ),
}));

describe('POST /api/auth/logout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('signs out the user and redirects with 303 to /login', async () => {
    mockSignOut.mockResolvedValue({ error: null });

    const request = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
    });

    const response = await POST(request);

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('http://localhost:3000/login');
  });

  it('still redirects cleanly to /login if signOut throws', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockSignOut.mockRejectedValue(new Error('network error'));

    const request = new NextRequest('https://example.com/api/auth/logout', {
      method: 'POST',
    });

    const response = await POST(request);

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('https://example.com/login');
    consoleSpy.mockRestore();
  });
});
