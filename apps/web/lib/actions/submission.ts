'use server';

import { revalidatePath } from 'next/cache';
import { GITHUB_REPO_REGEX, type Json } from '@competition/core';
import { getServerSupabase, getAdminSupabase } from '../supabase-server';
import { verifyTurnstileToken } from '../turnstile';
import { checkRateLimitAsync, RATE_LIMIT_CONFIGS, getClientIp } from '../security/rate-limit';

export interface SubmissionActionState {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  message?: string;
}

export interface SubmitProjectInput {
  githubUrl: string;
  documentationPath: string;
  customFields?: Record<string, unknown>;
}

/**
 * Handles project deliverable submissions and updates from authenticated team leaders.
 * Enforces server-side submission deadlines and strict GitHub repository validation.
 */
export async function submitProjectAction(
  _prevState: SubmissionActionState | null,
  formData: FormData
): Promise<SubmissionActionState> {
  const githubUrl = String(formData.get('githubUrl') || '').trim();
  const documentationPath = String(formData.get('documentationPath') || '').trim();
  const turnstileToken = formData.get('turnstileToken') ? String(formData.get('turnstileToken')) : undefined;

  // Extract dynamic custom fields prefixed with custom_
  const customFields: Record<string, unknown> = {};
  formData.forEach((value, key) => {
    if (key.startsWith('custom_')) {
      const fieldName = key.replace('custom_', '');
      customFields[fieldName] = value;
    }
  });

  // 1. Client input validation
  const fieldErrors: Record<string, string[]> = {};

  if (!githubUrl) {
    fieldErrors.githubUrl = ['GitHub repository URL is required.'];
  } else if (!GITHUB_REPO_REGEX.test(githubUrl)) {
    fieldErrors.githubUrl = [
      'Must be a valid GitHub repository URL (e.g. https://github.com/owner/repository).',
    ];
  }

  if (!documentationPath) {
    fieldErrors.documentationPath = ['Markdown documentation file is required.'];
  } else if (!documentationPath.endsWith('.md')) {
    fieldErrors.documentationPath = ['Documentation must be a Markdown (.md) file.'];
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      error: 'Please fix the validation errors in the submission form.',
      fieldErrors,
    };
  }

  const supabase = await getServerSupabase();
  const { data: authData, error: authErr } = await supabase.auth.getUser();

  if (authErr || !authData.user) {
    return {
      success: false,
      error: 'Authentication required. Please sign in.',
    };
  }

  // 2. Fetch leader's team
  const { data: team, error: teamErr } = await supabase
    .from('teams')
    .select('id, competition_id, status')
    .eq('leader_id', authData.user.id)
    .single();

  if (teamErr || !team) {
    return {
      success: false,
      error: 'Unauthorized: you are not registered as the leader of any team.',
    };
  }

  if (team.status === 'disabled' || team.status === 'rejected') {
    return {
      success: false,
      error: `Cannot submit project for a team with status "${team.status}".`,
    };
  }

  // Rate limiting check (20 updates per team/IP per hour)
  const clientIp = await getClientIp();
  const rateLimit = await checkRateLimitAsync(
    `submission:${team.id}:${clientIp}`,
    RATE_LIMIT_CONFIGS.SUBMISSION.limit,
    RATE_LIMIT_CONFIGS.SUBMISSION.windowMs
  );
  if (!rateLimit.success) {
    return {
      success: false,
      error: `Too many submission updates. Please try again in ${rateLimit.retryAfterSeconds} seconds.`,
    };
  }

  // 3. Fetch competition settings and verify deadline & security
  const { data: settings, error: settingsErr } = await supabase
    .from('competition_settings')
    .select('submission_deadline, submission_timezone, captcha_enabled')
    .eq('competition_id', team.competition_id)
    .single();

  if (settingsErr || !settings) {
    return {
      success: false,
      error: 'Failed to retrieve competition submission settings.',
    };
  }

  // Cloudflare Turnstile CAPTCHA verification
  if (settings.captcha_enabled) {
    const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileResult.success) {
      return {
        success: false,
        error: 'Security verification (CAPTCHA) failed. Please try again.',
      };
    }
  }

  if (settings.submission_deadline) {
    const deadline = new Date(settings.submission_deadline);
    if (new Date() > deadline) {
      return {
        success: false,
        error: 'The project submission deadline has passed. Submissions are now locked.',
      };
    }
  }

  // 4. Validate required custom submission fields
  const { data: requiredFields } = await supabase
    .from('submission_fields')
    .select('name, label, required')
    .eq('competition_id', team.competition_id)
    .eq('required', true);

  if (requiredFields && requiredFields.length > 0) {
    for (const field of requiredFields) {
      const val = customFields[field.name];
      if (val === undefined || val === null || String(val).trim() === '') {
        fieldErrors[field.name] = [`Field "${field.label}" is required.`];
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        success: false,
        error: 'Please fill in all required custom submission fields.',
        fieldErrors,
      };
    }
  }

  // 5. Upsert submission
  const { error: upsertErr } = await supabase
    .from('submissions')
    .upsert(
      {
        team_id: team.id,
        competition_id: team.competition_id,
        github_url: githubUrl,
        documentation_path: documentationPath,
        custom_fields: customFields as Json,
        submitted_at: new Date().toISOString(),
      },
      { onConflict: 'team_id' }
    );

  if (upsertErr) {
    return {
      success: false,
      error: upsertErr.message || 'Failed to record project submission.',
    };
  }

  // Non-blocking immutable audit log
  try {
    const adminClient = getAdminSupabase();
    if (adminClient && typeof adminClient.from === 'function') {
      const auditTable = adminClient.from('audit_logs');
      if (auditTable && typeof auditTable.insert === 'function') {
        await auditTable.insert({
          competition_id: team.competition_id,
          actor_id: authData.user.id,
          action: 'LEADER_SUBMIT_PROJECT',
          entity: 'submissions',
          entity_id: team.id,
          old_value: null,
          new_value: {
            team_id: team.id,
            github_url: githubUrl,
            documentation_path: documentationPath,
            custom_fields: customFields as Json,
          },
        });
      }
    }
  } catch (auditErr) {
    console.error('Non-critical audit log insertion failure:', auditErr);
  }

  revalidatePath('/leader/submission');
  revalidatePath('/leader');

  return {
    success: true,
    message: 'Project deliverables submitted successfully! You may update them until the deadline.',
  };
}
