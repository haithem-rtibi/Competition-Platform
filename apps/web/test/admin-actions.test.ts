import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  moveMemberAction,
  confirmTeamAction,
  rejectTeamAction,
  reopenTeamAction,
  renameTeamAction,
  updateCmsPageAction,
  updateLeaderPasswordAction,
  adminCreateTeamAndLeaderAction,
  upsertOrganizerAction,
  deleteOrganizerAction,
  purgeAuditLogsAction,
} from '../lib/actions/admin';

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

const mockAdminSupabase = {
  auth: {
    admin: {
      createUser: vi.fn(),
      deleteUser: vi.fn(),
      updateUserById: vi.fn(),
    },
  },
  from: vi.fn(),
  rpc: vi.fn(),
};

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() => Promise.resolve(mockSupabase)),
  getAdminSupabase: vi.fn().mockImplementation(() => mockAdminSupabase),
}));

describe('Admin Server Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('moveMemberAction', () => {
    it('rejects missing parameters', async () => {
      const result = await moveMemberAction('', 'team-a', 'team-b');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Missing required parameters');
    });

    it('rejects identical source and destination teams', async () => {
      const result = await moveMemberAction('member-1', 'team-a', 'team-a');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Source and destination teams must be different');
    });

    it('rejects unauthenticated caller', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('Session expired'),
      });

      const result = await moveMemberAction('member-1', 'team-a', 'team-b');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Authentication required');
    });

    it('rejects non-admin caller', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'user-not-admin' } },
        error: null,
      });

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
    });

    it('invokes fn_move_team_member RPC when admin is verified', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: { is_leader: false, full_name: 'Member 1' },
                  error: null,
                }),
              }),
            }),
          };
        }
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                error: null,
              }),
            }),
          }),
        };
      });

      mockSupabase.rpc.mockResolvedValue({ data: null, error: null });

      const result = await moveMemberAction('member-1', 'team-a', 'team-b');
      expect(result.success).toBe(true);
      expect(mockSupabase.rpc).toHaveBeenCalledWith('fn_move_team_member', {
        p_member_id: 'member-1',
        p_source_team_id: 'team-a',
        p_dest_team_id: 'team-b',
      });
    });

    it('rejects moving a team leader', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: { is_leader: true, full_name: 'Leader Alice' },
                  error: null,
                }),
              }),
            }),
          };
        }
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                error: null,
              }),
            }),
          }),
        };
      });

      const result = await moveMemberAction('leader-1', 'team-a', 'team-b');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Cannot move the Team Leader');
      expect(mockSupabase.rpc).not.toHaveBeenCalled();
    });

    it('handles RPC capacity error and returns clean message', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: { is_leader: false, full_name: 'Member 1' },
                  error: null,
                }),
              }),
            }),
          };
        }
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                error: null,
              }),
            }),
          }),
        };
      });

      mockSupabase.rpc.mockResolvedValue({
        data: null,
        error: new Error('Destination team is full (maximum 5 members)'),
      });

      const result = await moveMemberAction('member-1', 'team-a', 'team-b');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Destination team is full');
    });
  });

  describe('confirmTeamAction & rejectTeamAction', () => {
    it('confirms a team and creates an audit log entry', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      const mockInsertAudit = vi.fn().mockResolvedValue({ error: null });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1', name: 'Alpha Team', status: 'pending' },
                  error: null,
                }),
              }),
            }),
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ error: null }),
            }),
          };
        }
        if (table === 'audit_logs') {
          return { insert: mockInsertAudit };
        }
        return {};
      });

      const result = await confirmTeamAction('team-1');
      expect(result.success).toBe(true);
      expect(result.message).toContain('confirmed');
      expect(mockInsertAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'CONFIRM_TEAM',
          entity: 'teams',
          entity_id: 'team-1',
          new_value: { status: 'confirmed' },
        })
      );
    });

    it('rejects a team and logs audit record', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      const mockInsertAudit = vi.fn().mockResolvedValue({ error: null });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'team-1', name: 'Alpha Team', status: 'pending' },
                  error: null,
                }),
              }),
            }),
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ error: null }),
            }),
          };
        }
        if (table === 'audit_logs') {
          return { insert: mockInsertAudit };
        }
        return {};
      });

      const result = await rejectTeamAction('team-1', 'Duplicate roster');
      expect(result.success).toBe(true);
      expect(result.message).toContain('rejected');
      expect(mockInsertAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'REJECT_TEAM',
          entity: 'teams',
          entity_id: 'team-1',
        })
      );
    });
  });

  describe('updateCmsPageAction', () => {
    it('saves CMS page and writes audit log', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      const mockUpsert = vi.fn().mockResolvedValue({ error: null });
      const mockInsertAudit = vi.fn().mockResolvedValue({ error: null });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'cms_pages') {
          return { upsert: mockUpsert };
        }
        if (table === 'audit_logs') {
          return { insert: mockInsertAudit };
        }
        return {};
      });

      const result = await updateCmsPageAction('landing', {
        heroTitle: 'New Headline',
      });

      expect(result.success).toBe(true);
      expect(mockUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          competition_id: 'comp-uuid',
          page_key: 'landing',
          content: { heroTitle: 'New Headline' },
        }),
        { onConflict: 'competition_id,page_key' }
      );
    });
  });

  describe('updateLeaderPasswordAction', () => {
    it('validates password length and required parameters', async () => {
      const resMissing = await updateLeaderPasswordAction('', 'short');
      expect(resMissing.success).toBe(false);

      const resShort = await updateLeaderPasswordAction('leader-123', 'short');
      expect(resShort.success).toBe(false);
      expect(resShort.error).toContain('at least 8 characters');
    });

    it('updates password and logs audit action for authenticated admin', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-user' } },
        error: null,
      });

      const mockInsertAudit = vi.fn().mockResolvedValue({ error: null });
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: { id: 'team-1' }, error: null }),
                }),
              }),
            }),
          };
        }
        if (table === 'audit_logs') {
          return { insert: mockInsertAudit };
        }
        return {};
      });

      mockAdminSupabase.auth.admin.updateUserById.mockResolvedValue({
        data: { user: { id: 'leader-123' } },
        error: null,
      });

      const result = await updateLeaderPasswordAction('leader-123', 'NewValidPass123!');
      expect(result.success).toBe(true);
      expect(mockAdminSupabase.auth.admin.updateUserById).toHaveBeenCalledWith('leader-123', {
        password: 'NewValidPass123!',
        email_confirm: true,
      });
      expect(mockInsertAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'UPDATE_LEADER_PASSWORD',
          entity_id: 'leader-123',
        })
      );
    });

    it('refuses to change the password of a user outside the admin competition (IDOR regression)', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-user' } },
        error: null,
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      const result = await updateLeaderPasswordAction('victim-from-other-competition', 'NewValidPass123!');
      expect(result.success).toBe(false);
      expect(result.error).toContain('not a team leader in your competition');
      expect(mockAdminSupabase.auth.admin.updateUserById).not.toHaveBeenCalled();
    });
  });

  describe('adminCreateTeamAndLeaderAction', () => {
    it('validates input completeness and password length', async () => {
      const resIncomplete = await adminCreateTeamAndLeaderAction({
        teamName: '',
        fullName: 'John',
        email: 'john@example.com',
        password: 'password123',
      });
      expect(resIncomplete.success).toBe(false);

      const resShortPass = await adminCreateTeamAndLeaderAction({
        teamName: 'Team Alpha',
        fullName: 'John',
        email: 'john@example.com',
        password: '123',
      });
      expect(resShortPass.success).toBe(false);
      expect(resShortPass.error).toContain('at least 8 characters');
    });

    it('successfully provisions team and leader account', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-user' } },
        error: null,
      });

      const mockInsertAudit = vi.fn().mockResolvedValue({ error: null });
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'audit_logs') {
          return { insert: mockInsertAudit };
        }
        return {};
      });

      const mockUpdate = vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      });

      mockAdminSupabase.from.mockImplementation((table: string) => {
        if (table === 'teams') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                ilike: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null }),
                }),
              }),
            }),
            update: mockUpdate,
          };
        }
        return {};
      });

      mockAdminSupabase.auth.admin.createUser.mockResolvedValue({
        data: { user: { id: 'created-user-123' } },
        error: null,
      });

      mockAdminSupabase.rpc.mockResolvedValue({
        data: 'created-team-123',
        error: null,
      });

      const result = await adminCreateTeamAndLeaderAction({
        teamName: 'Cyber Phoenix',
        fullName: 'Alice Bob',
        email: 'alice@example.com',
        password: 'SecurePassword123!',
        status: 'confirmed',
      });

      expect(result.success).toBe(true);
      expect(mockAdminSupabase.auth.admin.createUser).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'SecurePassword123!',
        email_confirm: true,
        user_metadata: { full_name: 'Alice Bob' },
      });
      expect(mockAdminSupabase.rpc).toHaveBeenCalledWith('fn_register_team_leader', {
        p_user_id: 'created-user-123',
        p_competition_id: 'comp-uuid',
        p_full_name: 'Alice Bob',
        p_team_name: 'Cyber Phoenix',
      });
      expect(mockUpdate).toHaveBeenCalledWith({ status: 'confirmed' });
    });
  });

  describe('Organizing Committee Actions', () => {
    it('rejects upsertOrganizerAction when required fields are missing', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-user' } },
        error: null,
      });

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
      };
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        return mockQuery;
      });

      const result = await upsertOrganizerAction({
        first_name: '',
        last_name: 'Test',
        role_title: 'Jury',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('First name, last name, and role title are required');
    });

    it('successfully creates an organizer', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-user' } },
        error: null,
      });

      const mockInsert = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: { id: 'new-org-123' },
            error: null,
          }),
        }),
      });

      const mockAuditInsert = vi.fn().mockResolvedValue({ data: null, error: null });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'competition_organizers') {
          return { insert: mockInsert };
        }
        if (table === 'audit_logs') {
          return { insert: mockAuditInsert };
        }
        return {};
      });

      const result = await upsertOrganizerAction({
        first_name: 'Jane',
        last_name: 'Doe',
        role_title: 'Head of Jury',
        email: 'jane@example.com',
        bio_markdown: '### Bio\nExperienced mentor.',
      });

      expect(result.success).toBe(true);
      expect(mockInsert).toHaveBeenCalled();
      expect(mockAuditInsert).toHaveBeenCalled();
    });

    it('successfully deletes an organizer', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-user' } },
        error: null,
      });

      const mockDelete = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ error: null }),
        }),
      });

      const mockAuditInsert = vi.fn().mockResolvedValue({ data: null, error: null });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'competition_organizers') {
          return { delete: mockDelete };
        }
        if (table === 'audit_logs') {
          return { insert: mockAuditInsert };
        }
        return {};
      });

      const result = await deleteOrganizerAction('org-123');
      expect(result.success).toBe(true);
      expect(mockDelete).toHaveBeenCalled();
    });
  });

  describe('purgeAuditLogsAction', () => {
    it('purges audit logs successfully for verified admin', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-user-id' } },
        error: null,
      });

      const mockDelete = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          lt: vi.fn().mockResolvedValue({ error: null, count: 5 }),
        }),
      });

      const mockAuditInsert = vi.fn().mockResolvedValue({ error: null });

      mockAdminSupabase.from.mockImplementation((table: string) => {
        if (table === 'audit_logs') {
          return {
            delete: mockDelete,
            insert: mockAuditInsert,
          };
        }
        return {};
      });

      mockSupabase.from.mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-uuid', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        return {};
      });

      const result = await purgeAuditLogsAction({ olderThanDays: 30 });
      expect(result.success).toBe(true);
      expect(mockDelete).toHaveBeenCalled();
      expect(mockAuditInsert).toHaveBeenCalled();
    });

    it('rejects unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('No user'),
      });

      const result = await purgeAuditLogsAction();
      expect(result.success).toBe(false);
      expect(result.error).toContain('Authentication required');
    });
  });
});
