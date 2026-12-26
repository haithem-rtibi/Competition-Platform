import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  addMemberAction,
  updateMemberAction,
  removeMemberAction,
} from '../lib/actions/team';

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

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() => Promise.resolve(mockSupabase)),
  getAdminSupabase: vi.fn(),
}));

describe('Team Member Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('addMemberAction', () => {
    it('rejects invalid full name (< 2 chars)', async () => {
      const formData = new FormData();
      formData.set('fullName', 'A');
      formData.set('email', 'member@example.com');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.fieldErrors?.fullName).toBeDefined();
      expect(mockSupabase.from).not.toHaveBeenCalled();
    });

    it('rejects invalid email format', async () => {
      const formData = new FormData();
      formData.set('fullName', 'Alice Bob');
      formData.set('email', 'not-valid-email');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.fieldErrors?.email).toBeDefined();
      expect(mockSupabase.from).not.toHaveBeenCalled();
    });

    it('rejects unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('Not authenticated'),
      });

      const formData = new FormData();
      formData.set('fullName', 'Alice Bob');
      formData.set('email', 'alice@example.com');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Authentication required');
    });

    it('rejects user who does not lead an active team', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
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
      formData.set('fullName', 'Alice Bob');
      formData.set('email', 'alice@example.com');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('You do not lead an active team');
    });

    it('rejects adding members to a disabled or rejected team', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { id: 'team-1', competition_id: 'comp-1', status: 'rejected' },
              error: null,
            }),
          }),
        }),
      });

      const formData = new FormData();
      formData.set('fullName', 'Alice Bob');
      formData.set('email', 'alice@example.com');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Cannot add members to a rejected team');
    });

    it('rejects duplicate email within the team roster', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1', competition_id: 'comp-1', status: 'confirmed' },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: { id: 'existing-member-uuid' },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      const formData = new FormData();
      formData.set('fullName', 'Alice Bob');
      formData.set('email', 'alice@example.com');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('already exists in your team');
      expect(result.fieldErrors?.email).toBeDefined();
    });

    it('handles RPC capacity error when team is full', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1', competition_id: 'comp-1', status: 'confirmed' },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: null,
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      mockSupabase.rpc.mockResolvedValue({
        data: null,
        error: new Error('Team has reached maximum capacity of 5 members.'),
      });

      const formData = new FormData();
      formData.set('fullName', 'Alice Bob');
      formData.set('email', 'alice@example.com');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('maximum capacity');
    });

    it('successfully adds team member and returns member ID', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1', competition_id: 'comp-1', status: 'confirmed' },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: null,
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      mockSupabase.rpc.mockResolvedValue({
        data: 'new-member-uuid-456',
        error: null,
      });

      const formData = new FormData();
      formData.set('fullName', 'Alice Bob');
      formData.set('email', 'alice@example.com');
      formData.set('roleTitle', 'Frontend Engineer');

      const result = await addMemberAction(null, formData);
      expect(result.success).toBe(true);
      expect(result.memberId).toBe('new-member-uuid-456');
      expect(mockSupabase.rpc).toHaveBeenCalledWith('fn_add_team_member', {
        p_team_id: 'team-1',
        p_full_name: 'Alice Bob',
        p_email: 'alice@example.com',
        p_role_title: 'Frontend Engineer',
      });
    });
  });

  describe('updateMemberAction', () => {
    it('rejects missing member ID', async () => {
      const formData = new FormData();
      formData.set('fullName', 'Alice Bob');

      const result = await updateMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Member ID is missing');
    });

    it('rejects short full name', async () => {
      const formData = new FormData();
      formData.set('memberId', 'member-1');
      formData.set('fullName', 'A');

      const result = await updateMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.fieldErrors?.fullName).toBeDefined();
    });

    it('rejects unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('No user'),
      });

      const formData = new FormData();
      formData.set('memberId', 'member-1');
      formData.set('fullName', 'Alice Bob');

      const result = await updateMemberAction(null, formData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Authentication required');
    });

    it('successfully updates member details', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1' },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: { id: 'member-1', is_leader: false },
                    error: null,
                  }),
                }),
              }),
            }),
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({ error: null }),
              }),
            }),
          };
        }
        return {};
      });

      const formData = new FormData();
      formData.set('memberId', 'member-1');
      formData.set('fullName', 'Alice Updated');
      formData.set('roleTitle', 'Lead Architect');

      const result = await updateMemberAction(null, formData);
      expect(result.success).toBe(true);
      expect(result.memberId).toBe('member-1');
    });
  });

  describe('removeMemberAction', () => {
    it('rejects empty member ID', async () => {
      const result = await removeMemberAction('');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Member ID is missing');
    });

    it('rejects unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('No auth'),
      });

      const result = await removeMemberAction('member-1');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Authentication required');
    });

    it('rejects removing the team leader', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1' },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: { is_leader: true },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      const result = await removeMemberAction('leader-member-id');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Cannot remove the Team Leader');
      expect(mockSupabase.rpc).not.toHaveBeenCalled();
    });

    it('invokes fn_remove_team_member and succeeds', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1' },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: { is_leader: false },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      mockSupabase.rpc.mockResolvedValue({
        data: null,
        error: null,
      });

      const result = await removeMemberAction('member-to-remove');
      expect(result.success).toBe(true);
      expect(mockSupabase.rpc).toHaveBeenCalledWith('fn_remove_team_member', {
        p_team_id: 'team-1',
        p_member_id: 'member-to-remove',
      });
    });

    it('handles RPC error when removing member', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1' },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: { is_leader: false },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      mockSupabase.rpc.mockResolvedValue({
        data: null,
        error: new Error('Member not found or unauthorized.'),
      });

      const result = await removeMemberAction('member-to-remove');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Member not found or unauthorized');
    });
  });
});
