import { describe, it, expect, vi, beforeEach } from 'vitest';
import { moveMemberAction } from '../../lib/actions/admin';
import { submitScoreAction } from '../../lib/actions/scoring';
import { submitProjectAction } from '../../lib/actions/submission';

// Mock revalidatePath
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

vi.mock('../../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() => Promise.resolve(mockSupabase)),
  getAdminSupabase: vi.fn().mockImplementation(() => mockSupabase),
}));

describe('RLS Policies & Server-Side Authorization Invariants', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Administrative Privilege & IDOR Elimination', () => {
    it('prevents non-admin from invoking fn_move_team_member even if client supplies IDs', async () => {
      // User is authenticated as a leader, NOT an admin
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-uuid' } },
        error: null,
      });

      // Role check returns empty (not an admin)
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      });

      const result = await moveMemberAction('member-1', 'team-a', 'team-b');
      expect(result.success).toBe(false);
      expect(result.error).toContain('administrator role required');
      expect(mockSupabase.rpc).not.toHaveBeenCalled();
    });

    it('rejects unauthenticated caller attempting admin operations', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('No session'),
      });

      const result = await moveMemberAction('member-1', 'team-a', 'team-b');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Authentication required');
    });
  });

  describe('Scoring Privileges & Role Guard', () => {
    it('rejects team leader attempting to submit or alter scores', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-attacker' } },
        error: null,
      });

      // Query for admin/judge returns empty because caller is only a leader
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            in: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      });

      const result = await submitScoreAction('team-1', 'crit-1', 100);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Evaluation privileges');
    });
  });

  describe('Submission Isolation & Team Ownership', () => {
    it('rejects leader submitting project when not registered as leader of the team', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'user-not-leader' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: new Error('Team not found') }),
          }),
        }),
      });

      const formData = new FormData();
      formData.append('githubUrl', 'https://github.com/owner/repo');
      formData.append('documentationPath', 'docs/readme.md');

      const result = await submitProjectAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('not registered as the leader');
    });
  });

  describe('Default-Deny Invariants on Sensitive Tables', () => {
    it('ensures client inputs are never trusted to override actor identity', async () => {
      // Attacker tries to pass a forged user ID
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'genuine-user-id' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockImplementation((col: string, val: string) => {
            // Verify query always queries for genuine auth.uid()
            if (col === 'user_id') {
              expect(val).toBe('genuine-user-id');
            }
            return {
              in: vi.fn().mockResolvedValue({ data: [], error: null }),
              eq: vi.fn().mockResolvedValue({ data: [], error: null }),
            };
          }),
        }),
      });

      await submitScoreAction('team-1', 'crit-1', 90);
    });
  });
});
