import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  verifyAdminUser,
  moveMemberAction,
  confirmTeamAction,
  updateFeatureFlagAction,
} from '../lib/actions/admin';

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

const mockSupabase = {
  auth: {
    getUser: vi.fn(),
  },
  from: vi.fn(),
  rpc: vi.fn(),
};

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() => Promise.resolve(mockSupabase)),
  getAdminSupabase: vi.fn(),
}));

describe('Admin Security Guard & Role Enforcement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated users attempting to access admin operations', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: new Error('No active session'),
    });

    const guard = await verifyAdminUser();
    expect(guard.authorized).toBe(false);
    expect(guard.error).toContain('Authentication required');

    const moveRes = await moveMemberAction('m1', 't1', 't2');
    expect(moveRes.success).toBe(false);
    expect(moveRes.error).toContain('Authentication required');
  });

  it('rejects users with team leader role attempting admin operations', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'leader-only-user' } },
      error: null,
    });

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            // Only 'leader' role in competition_roles, not 'admin'
            data: [],
            error: null,
          }),
        }),
      }),
    });

    const guard = await verifyAdminUser();
    expect(guard.authorized).toBe(false);
    expect(guard.error).toContain('Competition administrator role required');

    const confirmRes = await confirmTeamAction('team-1');
    expect(confirmRes.success).toBe(false);
    expect(confirmRes.error).toContain('administrator role required');
  });

  it('rejects users with judge role attempting admin operations', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'judge-only-user' } },
      error: null,
    });

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
      }),
    });

    const flagRes = await updateFeatureFlagAction('leaderboard', false);
    expect(flagRes.success).toBe(false);
    expect(flagRes.error).toContain('administrator role required');
  });

  it('permits authorized admins to perform privileged operations', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'legit-admin-user' } },
      error: null,
    });

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            data: [{ competition_id: 'comp-100', role: 'admin' }],
            error: null,
          }),
        }),
      }),
    });

    const guard = await verifyAdminUser();
    expect(guard.authorized).toBe(true);
    expect(guard.userId).toBe('legit-admin-user');
    expect(guard.competitionId).toBe('comp-100');
  });
});
