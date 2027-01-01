import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handleRegisterLeader } from '../lib/actions/auth';
import { clearRateLimitStore } from '../lib/security/rate-limit';

// Mock Supabase admin client and Turnstile helper
const mockAdminClient = {
  from: vi.fn(),
  rpc: vi.fn(),
  auth: {
    admin: {
      createUser: vi.fn(),
      deleteUser: vi.fn(),
    },
  },
};

vi.mock('../lib/supabase-server', () => ({
  getServerSupabase: vi.fn(),
  getAdminSupabase: () => mockAdminClient,
}));

vi.mock('../lib/turnstile', () => ({
  verifyTurnstileToken: vi.fn().mockResolvedValue({ success: true }),
}));

describe('Leader Registration Flow & Rollback Compensation', () => {
  const validPayload = {
    fullName: 'Ada Lovelace',
    email: 'ada@example.com',
    password: 'securePassword123',
    teamName: 'Analytical Engines',
  };

  const defaultComp = {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'National Hackathon',
    status: 'active',
  };

  const defaultSettings = {
    competition_id: '11111111-1111-1111-1111-111111111111',
    registration_status: 'open',
    registration_deadline: '2099-12-31T23:59:59Z',
    max_teams: 20,
    captcha_enabled: false,
  };

  function setupTableMocks(overrides?: {
    comp?: typeof defaultComp | null;
    settings?: Partial<typeof defaultSettings> | null;
    teamCount?: number;
    existingTeam?: { id: string } | null;
    attemptId?: string;
  }) {
    const comp = overrides?.comp !== undefined ? overrides.comp : defaultComp;
    const settings = overrides?.settings !== undefined ? overrides.settings : defaultSettings;
    const teamCount = overrides?.teamCount ?? 5;
    const existingTeam = overrides?.existingTeam ?? null;
    const attemptId = overrides?.attemptId ?? 'attempt-uuid-1';

    mockAdminClient.from.mockImplementation((tableName: string) => {
      if (tableName === 'competitions') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue({ data: comp ? [comp] : [], error: null }),
              }),
            }),
          }),
        };
      }

      if (tableName === 'competition_settings') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({ data: settings, error: settings ? null : new Error('Not found') }),
            }),
          }),
        };
      }

      if (tableName === 'teams') {
        return {
          select: vi.fn((_cols: string, opts?: { count?: string; head?: boolean }) => {
            if (opts?.count === 'exact') {
              return {
                eq: vi.fn().mockResolvedValue({ count: teamCount, error: null }),
              };
            }
            return {
              eq: vi.fn().mockReturnValue({
                ilike: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: existingTeam, error: null }),
                }),
              }),
            };
          }),
        };
      }

      if (tableName === 'registration_attempts') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({ data: { id: attemptId }, error: null }),
            }),
          }),
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ error: null }),
          }),
        };
      }

      return {};
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    clearRateLimitStore();
  });

  it('rejects invalid inputs before database interaction', async () => {
    const result = await handleRegisterLeader({
      fullName: '',
      email: 'invalid-email',
      password: '123',
      teamName: 'A',
    });

    expect(result.success).toBe(false);
    expect(result.fieldErrors).toBeDefined();
    expect(mockAdminClient.from).not.toHaveBeenCalled();
  });

  it('rejects registration when registration is closed', async () => {
    setupTableMocks({
      settings: {
        ...defaultSettings,
        registration_status: 'closed',
      },
    });

    const result = await handleRegisterLeader(validPayload);
    expect(result.success).toBe(false);
    expect(result.error).toContain('closed');
  });

  it('rejects registration when deadline has passed', async () => {
    setupTableMocks({
      settings: {
        ...defaultSettings,
        registration_deadline: '2020-01-01T00:00:00Z',
      },
    });

    const result = await handleRegisterLeader(validPayload);
    expect(result.success).toBe(false);
    expect(result.error).toContain('deadline has passed');
  });

  it('rejects registration when max teams capacity is reached', async () => {
    setupTableMocks({
      teamCount: 20, // max_teams is 20
    });

    const result = await handleRegisterLeader(validPayload);
    expect(result.success).toBe(false);
    expect(result.error).toContain('maximum capacity');
  });

  it('rejects registration when team name already exists', async () => {
    setupTableMocks({
      existingTeam: { id: 'team-existing-uuid' },
    });

    const result = await handleRegisterLeader(validPayload);
    expect(result.success).toBe(false);
    expect(result.error).toContain('already taken');
  });

  it('successfully creates auth user and provisions team leader', async () => {
    setupTableMocks();

    // Auth create user succeeds
    mockAdminClient.auth.admin.createUser.mockResolvedValue({
      data: { user: { id: 'auth-user-999', email: 'ada@example.com' } },
      error: null,
    });

    // RPC fn_register_team_leader succeeds
    mockAdminClient.rpc.mockResolvedValue({
      data: 'new-team-id-888',
      error: null,
    });

    const result = await handleRegisterLeader(validPayload);

    expect(result.success).toBe(true);
    expect(result.teamId).toBe('new-team-id-888');
    expect(mockAdminClient.auth.admin.createUser).toHaveBeenCalledTimes(1);
    expect(mockAdminClient.rpc).toHaveBeenCalledWith('fn_register_team_leader', {
      p_user_id: 'auth-user-999',
      p_competition_id: defaultComp.id,
      p_full_name: 'Ada Lovelace',
      p_team_name: 'Analytical Engines',
    });
  });

  it('triggers compensation rollback (deletes auth user) when RPC fails', async () => {
    setupTableMocks();

    // Auth user created
    mockAdminClient.auth.admin.createUser.mockResolvedValue({
      data: { user: { id: 'auth-user-999', email: 'ada@example.com' } },
      error: null,
    });

    // RPC fails (e.g. concurrent race condition)
    mockAdminClient.rpc.mockResolvedValue({
      data: null,
      error: new Error('Team capacity suddenly exceeded'),
    });

    mockAdminClient.auth.admin.deleteUser.mockResolvedValue({ error: null });

    const result = await handleRegisterLeader(validPayload);

    expect(result.success).toBe(false);
    expect(result.error).toContain('Team capacity suddenly exceeded');
    // Verify deleteUser was called as compensation
    expect(mockAdminClient.auth.admin.deleteUser).toHaveBeenCalledWith('auth-user-999');
  });
});
