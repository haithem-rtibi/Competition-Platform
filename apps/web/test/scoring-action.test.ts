import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  submitScoreAction,
  upsertCriteriaAction,
  deleteCriteriaAction,
  updateLeaderboardSettingsAction,
} from '../lib/actions/scoring';

// Mock revalidatePath
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

const mockSupabase = {
  auth: {
    getUser: vi.fn(),
  },
  from: vi.fn(),
};

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() => Promise.resolve(mockSupabase)),
}));

describe('Scoring & Leaderboard Server Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('submitScoreAction', () => {
    it('rejects missing parameters', async () => {
      const result = await submitScoreAction('', 'crit-1', 50);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Team ID, Criteria ID, and score are required');
    });

    it('rejects unauthenticated caller', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('Session expired'),
      });

      const result = await submitScoreAction('team-1', 'crit-1', 50);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Authentication required');
    });

    it('rejects caller without judge or admin role', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'user-regular' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            in: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      });

      const result = await submitScoreAction('team-1', 'crit-1', 50);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Evaluation privileges');
    });

    it('rejects score exceeding criteria max_score', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'judge-uuid' } },
        error: null,
      });

      const mockFrom = vi.fn().mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                in: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-1', role: 'judge' }],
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
                  single: vi.fn().mockResolvedValue({
                    data: { id: 'team-1', name: 'Alpha Team', competition_id: 'comp-1' },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === 'score_criteria') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: { id: 'crit-1', name: 'Innovation', max_score: 100, weight: 1.5 },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      mockSupabase.from = mockFrom;

      // Score 150 > max_score 100
      const result = await submitScoreAction('team-1', 'crit-1', 150);
      expect(result.success).toBe(false);
      expect(result.error).toContain('maximum allowable score (100)');
    });

    it('rejects negative score', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'judge-uuid' } },
        error: null,
      });

      const mockFrom = vi.fn().mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                in: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-1', role: 'judge' }],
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
                  single: vi.fn().mockResolvedValue({
                    data: { id: 'team-1', name: 'Alpha Team', competition_id: 'comp-1' },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === 'score_criteria') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: { id: 'crit-1', name: 'Innovation', max_score: 100, weight: 1.5 },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      mockSupabase.from = mockFrom;

      const result = await submitScoreAction('team-1', 'crit-1', -5);
      expect(result.success).toBe(false);
      expect(result.error).toContain('between 0 and maximum allowable score');
    });

    it('successfully upserts valid score and logs audit event', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'judge-uuid' } },
        error: null,
      });

      const mockInsertAudit = vi.fn().mockResolvedValue({ data: null, error: null });
      const mockUpsertScore = vi.fn().mockResolvedValue({ data: null, error: null });

      const mockFrom = vi.fn().mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                in: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-1', role: 'judge' }],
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
                  single: vi.fn().mockResolvedValue({
                    data: { id: 'team-1', name: 'Alpha Team', competition_id: 'comp-1' },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === 'score_criteria') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: { id: 'crit-1', name: 'Innovation', max_score: 100, weight: 1.5 },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === 'scores') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                  }),
                }),
              }),
            }),
            upsert: mockUpsertScore,
          };
        }
        if (table === 'audit_logs') {
          return {
            insert: mockInsertAudit,
          };
        }
        return {};
      });

      mockSupabase.from = mockFrom;

      const result = await submitScoreAction('team-1', 'crit-1', 92, 'Excellent prototype');
      expect(result.success).toBe(true);
      expect(mockUpsertScore).toHaveBeenCalledWith(
        expect.objectContaining({
          team_id: 'team-1',
          criteria_id: 'crit-1',
          judge_id: 'judge-uuid',
          score: 92,
          notes: 'Excellent prototype',
        }),
        { onConflict: 'team_id,criteria_id,judge_id' }
      );
      expect(mockInsertAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          competition_id: 'comp-1',
          actor_id: 'judge-uuid',
          action: 'SUBMIT_SCORE',
          entity: 'scores',
        })
      );
    });
  });

  describe('upsertCriteriaAction', () => {
    it('validates non-empty name and positive weight/maxScore', async () => {
      const res1 = await upsertCriteriaAction({ name: '', weight: 1, max_score: 100 });
      expect(res1.success).toBe(false);
      expect(res1.error).toContain('Criterion name is required');

      const res2 = await upsertCriteriaAction({ name: 'Speed', weight: 0, max_score: 100 });
      expect(res2.success).toBe(false);
      expect(res2.error).toContain('Weight multiplier must be greater than 0');

      const res3 = await upsertCriteriaAction({ name: 'Speed', weight: 1, max_score: -10 });
      expect(res3.success).toBe(false);
      expect(res3.error).toContain('Maximum score must be greater than 0');
    });

    it('rejects non-admin caller', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'judge-uuid' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      });

      const res = await upsertCriteriaAction({ name: 'Speed', weight: 1, max_score: 100 });
      expect(res.success).toBe(false);
      expect(res.error).toContain('administrator role required');
    });
  });

  describe('updateLeaderboardSettingsAction', () => {
    it('rejects winner count less than 1', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({
              data: [{ competition_id: 'comp-1', role: 'admin' }],
              error: null,
            }),
          }),
        }),
      });

      const formData = new FormData();
      formData.append('leaderboardEnabled', 'true');
      formData.append('winnerCount', '0');

      const res = await updateLeaderboardSettingsAction(formData);
      expect(res.success).toBe(false);
      expect(res.error).toContain('Winner count must be at least 1');
    });

    it('successfully updates leaderboard settings for admin', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'admin-uuid' } },
        error: null,
      });

      const mockUpdate = vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      });
      const mockInsertAudit = vi.fn().mockResolvedValue({ data: null, error: null });

      mockSupabase.from = vi.fn().mockImplementation((table: string) => {
        if (table === 'competition_roles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [{ competition_id: 'comp-1', role: 'admin' }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'competition_settings') {
          return {
            update: mockUpdate,
          };
        }
        if (table === 'audit_logs') {
          return {
            insert: mockInsertAudit,
          };
        }
        return {};
      });

      const formData = new FormData();
      formData.append('leaderboardEnabled', 'true');
      formData.append('winnerCount', '5');
      formData.append('showScores', 'false');
      formData.append('showRanking', 'true');
      formData.append('showTeamMembers', 'true');

      const res = await updateLeaderboardSettingsAction(formData);
      expect(res.success).toBe(true);
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          leaderboard_enabled: true,
          winner_count: 5,
          show_scores: false,
          show_ranking: true,
          show_team_members: true,
        })
      );
    });
  });
});
