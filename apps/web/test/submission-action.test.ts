import { describe, it, expect, vi, beforeEach } from 'vitest';
import { submitProjectAction } from '../lib/actions/submission';
import { clearRateLimitStore } from '../lib/security/rate-limit';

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
  getAdminSupabase: vi.fn(),
}));

describe('Project Submission Action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearRateLimitStore();
  });

  it('rejects invalid GitHub repository URL', async () => {
    const formData = new FormData();
    formData.set('githubUrl', 'https://gitlab.com/owner/repo');
    formData.set('documentationPath', 'submissions/team-1/README.md');

    const result = await submitProjectAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.fieldErrors?.githubUrl).toBeDefined();
    expect(mockSupabase.from).not.toHaveBeenCalled();
  });

  it('rejects missing or non-Markdown documentation file', async () => {
    const formData = new FormData();
    formData.set('githubUrl', 'https://github.com/team-alpha/project');
    formData.set('documentationPath', 'submissions/team-1/documentation.pdf');

    const result = await submitProjectAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.fieldErrors?.documentationPath).toBeDefined();
    expect(mockSupabase.from).not.toHaveBeenCalled();
  });

  it('rejects unauthenticated user', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: new Error('Session expired'),
    });

    const formData = new FormData();
    formData.set('githubUrl', 'https://github.com/team-alpha/project');
    formData.set('documentationPath', 'submissions/team-1/README.md');

    const result = await submitProjectAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Authentication required');
  });

  it('rejects user who is not a team leader', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-not-leader' } },
      error: null,
    });

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: null, error: new Error('Not found') }),
        }),
      }),
    });

    const formData = new FormData();
    formData.set('githubUrl', 'https://github.com/team-alpha/project');
    formData.set('documentationPath', 'submissions/team-1/README.md');

    const result = await submitProjectAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Unauthorized: you are not registered as the leader');
  });

  it('rejects submission if submission deadline has passed', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'leader-123' } },
      error: null,
    });

    // Mock past deadline (yesterday)
    const pastDeadline = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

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
      if (table === 'competition_settings') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  submission_deadline: pastDeadline,
                  submission_timezone: 'UTC',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const formData = new FormData();
    formData.set('githubUrl', 'https://github.com/team-alpha/project');
    formData.set('documentationPath', 'submissions/team-1/README.md');

    const result = await submitProjectAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.error).toContain('deadline has passed');
  });

  it('rejects submission if required custom field is missing', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'leader-123' } },
      error: null,
    });

    // Future deadline
    const futureDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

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
      if (table === 'competition_settings') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  submission_deadline: futureDeadline,
                  submission_timezone: 'UTC',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'submission_fields') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [
                  { name: 'demo_video_url', label: 'Demo Video URL', required: true },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const formData = new FormData();
    formData.set('githubUrl', 'https://github.com/team-alpha/project');
    formData.set('documentationPath', 'submissions/team-1/README.md');
    // Omitting custom_demo_video_url

    const result = await submitProjectAction(null, formData);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Please fill in all required custom submission fields');
    expect(result.fieldErrors?.demo_video_url).toBeDefined();
  });

  it('successfully saves project submission when all validations pass', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'leader-123' } },
      error: null,
    });

    const futureDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const mockUpsert = vi.fn().mockResolvedValue({ error: null });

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
      if (table === 'competition_settings') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  submission_deadline: futureDeadline,
                  submission_timezone: 'UTC',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'submission_fields') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [
                  { name: 'demo_video_url', label: 'Demo Video URL', required: true },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'submissions') {
        return {
          upsert: mockUpsert,
        };
      }
      return {};
    });

    const formData = new FormData();
    formData.set('githubUrl', 'https://github.com/team-alpha/project');
    formData.set('documentationPath', 'submissions/team-1/README.md');
    formData.set('custom_demo_video_url', 'https://youtube.com/watch?v=123');

    const result = await submitProjectAction(null, formData);
    expect(result.success).toBe(true);
    expect(result.message).toContain('submitted successfully');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        team_id: 'team-1',
        competition_id: 'comp-1',
        github_url: 'https://github.com/team-alpha/project',
        documentation_path: 'submissions/team-1/README.md',
        custom_fields: {
          demo_video_url: 'https://youtube.com/watch?v=123',
        },
      }),
      { onConflict: 'team_id' }
    );
  });
});
