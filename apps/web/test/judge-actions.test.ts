import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createJudgeAction,
  deleteJudgeAction,
  updateReviewSettingsAction,
  claimSubmissionAction,
  releaseSubmissionAction,
  submitEvaluationAction,
} from '../lib/actions/judge';
import { createJudgeSchema, reviewSettingsSchema, submitEvaluationSchema } from '@competition/core';

// Mock next/cache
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
    },
  },
  from: vi.fn(),
};

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn().mockImplementation(() => Promise.resolve(mockSupabase)),
  getAdminSupabase: vi.fn().mockImplementation(() => mockAdminSupabase),
}));

describe('Judge & Review System Server Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Validation Schemas', () => {
    it('validates judge creation input', () => {
      const valid = createJudgeSchema.safeParse({
        fullName: 'Dr. Jane Smith',
        email: 'jane@univ.edu',
        password: 'securePassword123',
      });
      expect(valid.success).toBe(true);

      const invalid = createJudgeSchema.safeParse({
        fullName: 'J',
        email: 'invalid-email',
        password: 'short',
      });
      expect(invalid.success).toBe(false);
    });

    it('validates review settings input across paradigms', () => {
      const validConsensus = reviewSettingsSchema.safeParse({
        reviewMode: 'quota_consensus',
        requiredReviewsPerTeam: 3,
        claimLockMinutes: 60,
        blindReviewing: true,
        allowJudgeClaiming: true,
      });
      expect(validConsensus.success).toBe(true);

      const validExclusive = reviewSettingsSchema.safeParse({
        reviewMode: 'exclusive_claim',
        requiredReviewsPerTeam: 1,
        claimLockMinutes: 30,
        blindReviewing: false,
        allowJudgeClaiming: true,
      });
      expect(validExclusive.success).toBe(true);

      const invalidMode = reviewSettingsSchema.safeParse({
        reviewMode: 'unknown_mode',
      });
      expect(invalidMode.success).toBe(false);
    });

    it('validates evaluation submission payload', () => {
      const valid = submitEvaluationSchema.safeParse({
        teamId: '11111111-1111-1111-1111-111111111111',
        scores: [
          {
            criteriaId: '22222222-2222-2222-2222-222222222222',
            score: 85,
            notes: 'Strong architecture',
          },
        ],
        feedback: 'Excellent execution',
      });
      expect(valid.success).toBe(true);
    });
  });

  describe('claimSubmissionAction', () => {
    it('rejects unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new Error('No user session'),
      });

      const res = await claimSubmissionAction('team-1');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Authentication required');
    });

    it('successfully claims project via RPC for authorized judge', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'judge-1' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            in: vi.fn().mockResolvedValue({
              data: [{ competition_id: 'comp-1', role: 'judge' }],
              error: null,
            }),
          }),
        }),
      });

      mockSupabase.rpc.mockResolvedValue({
        data: { success: true, message: 'Claimed' },
        error: null,
      });

      const res = await claimSubmissionAction('team-1');
      expect(res.success).toBe(true);
      expect(mockSupabase.rpc).toHaveBeenCalledWith('fn_claim_submission', {
        p_team_id: 'team-1',
      });
    });
  });

  describe('releaseSubmissionAction', () => {
    it('successfully releases claim via RPC for authorized judge', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'judge-1' } },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            in: vi.fn().mockResolvedValue({
              data: [{ competition_id: 'comp-1', role: 'judge' }],
              error: null,
            }),
          }),
        }),
      });

      mockSupabase.rpc.mockResolvedValue({
        data: { success: true },
        error: null,
      });

      const res = await releaseSubmissionAction('team-1');
      expect(res.success).toBe(true);
      expect(mockSupabase.rpc).toHaveBeenCalledWith('fn_release_submission', {
        p_team_id: 'team-1',
      });
    });
  });
});
