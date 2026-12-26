'use server';

import { revalidatePath } from 'next/cache';
import { getServerSupabase, getAdminSupabase } from '../supabase-server';
import { verifyAdminUser } from './admin';
import {
  createJudgeSchema,
  reviewSettingsSchema,
  submitEvaluationSchema,
  type ReviewMode,
} from '@competition/core';

export interface JudgeActionResult {
  success: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  data?: unknown;
}

/**
 * Verifies that the caller has 'admin' or 'judge' role for the competition.
 */
export async function verifyEvaluatorUser(specifiedCompId?: string) {
  const supabase = await getServerSupabase();
  const { data: authData, error: authErr } = await supabase.auth.getUser();

  if (authErr || !authData.user) {
    return { authorized: false, error: 'Authentication required. Please sign in.' };
  }

  let query = supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .in('role', ['admin', 'judge']);

  if (specifiedCompId) {
    query = query.eq('competition_id', specifiedCompId);
  }

  const { data: roles, error: rolesErr } = await query;

  if (rolesErr || !roles || roles.length === 0) {
    return {
      authorized: false,
      error: 'Unauthorized: Evaluator role (judge or admin) required.',
    };
  }

  const activeCompetitionId = specifiedCompId || roles[0].competition_id;
  const role = roles[0].role;

  return {
    authorized: true,
    userId: authData.user.id,
    competitionId: activeCompetitionId,
    role,
    supabase,
  };
}

/**
 * Server Action for admin to create a new judge account and assign to the competition.
 */
export async function createJudgeAction(
  _prevState: JudgeActionResult | null,
  formData: FormData
): Promise<JudgeActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const rawInput = {
    fullName: String(formData.get('fullName') || '').trim(),
    email: String(formData.get('email') || '').trim().toLowerCase(),
    password: String(formData.get('password') || ''),
  };

  const validation = createJudgeSchema.safeParse(rawInput);
  if (!validation.success) {
    return {
      success: false,
      error: 'Please correct the validation errors in the form.',
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  const { fullName, email, password } = validation.data;
  const adminClient = getAdminSupabase();

  try {
    let judgeUserId: string;

    // Check if user already exists in auth
    const { data: createData, error: createErr } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (createErr) {
      if (
        createErr.message?.toLowerCase().includes('already registered') ||
        createErr.message?.toLowerCase().includes('already exists')
      ) {
        // User already exists, fetch their ID via profiles or admin
        const { data: existingProfile } = await adminClient
          .from('profiles')
          .select('id')
          .eq('email', email)
          .maybeSingle();

        if (existingProfile) {
          judgeUserId = existingProfile.id;
        } else {
          return {
            success: false,
            error: 'An account with this email exists but profile could not be located.',
          };
        }
      } else {
        return {
          success: false,
          error: createErr.message || 'Failed to create reviewer account.',
        };
      }
    } else if (createData?.user) {
      judgeUserId = createData.user.id;
    } else {
      return { success: false, error: 'Failed to provision judge user.' };
    }

    // Upsert profile record
    await adminClient.from('profiles').upsert(
      {
        id: judgeUserId,
        full_name: fullName,
        email,
      },
      { onConflict: 'id' }
    );

    // Upsert role record
    const { error: roleErr } = await adminClient.from('competition_roles').upsert(
      {
        competition_id: auth.competitionId,
        user_id: judgeUserId,
        role: 'judge',
      },
      { onConflict: 'competition_id,user_id,role' }
    );

    if (roleErr) {
      return { success: false, error: roleErr.message || 'Failed to assign judge role.' };
    }

    // Record audit log
    await adminClient.from('audit_logs').insert({
      competition_id: auth.competitionId,
      actor_id: auth.userId,
      action: 'CREATE_JUDGE',
      entity: 'competition_roles',
      entity_id: `${auth.competitionId}_${judgeUserId}`,
      old_value: null,
      new_value: { email, full_name: fullName, role: 'judge' },
    });

    revalidatePath('/admin/judges');
    return {
      success: true,
      message: `Reviewer account for ${fullName} (${email}) created and assigned successfully.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Failed to create reviewer: ${errorMsg}`,
    };
  }
}

/**
 * Server Action for admin to delete/remove a judge role from the competition.
 */
export async function deleteJudgeAction(judgeId: string): Promise<JudgeActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const adminClient = getAdminSupabase();

  // Release any active claimed assignments
  await adminClient
    .from('evaluation_assignments')
    .update({ status: 'released', updated_at: new Date().toISOString() })
    .eq('competition_id', auth.competitionId)
    .eq('judge_id', judgeId)
    .eq('status', 'claimed');

  // Remove role
  const { error: roleErr } = await adminClient
    .from('competition_roles')
    .delete()
    .eq('competition_id', auth.competitionId)
    .eq('user_id', judgeId)
    .eq('role', 'judge');

  if (roleErr) {
    return { success: false, error: roleErr.message || 'Failed to remove judge role.' };
  }

  // Record audit log
  await adminClient.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'DELETE_JUDGE',
    entity: 'competition_roles',
    entity_id: `${auth.competitionId}_${judgeId}`,
    old_value: { role: 'judge', judge_id: judgeId },
    new_value: null,
  });

  revalidatePath('/admin/judges');
  return { success: true, message: 'Reviewer removed from competition successfully.' };
}

/**
 * Server Action for admin to update review workflow settings.
 */
export async function updateReviewSettingsAction(
  _prevState: JudgeActionResult | null,
  formData: FormData
): Promise<JudgeActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const rawInput = {
    reviewMode: (formData.get('reviewMode') as ReviewMode) || 'quota_consensus',
    requiredReviewsPerTeam: parseInt(String(formData.get('requiredReviewsPerTeam') || '2'), 10),
    claimLockMinutes: parseInt(String(formData.get('claimLockMinutes') || '60'), 10),
    blindReviewing: formData.get('blindReviewing') === 'true',
    allowJudgeClaiming: formData.get('allowJudgeClaiming') === 'true',
  };

  const validation = reviewSettingsSchema.safeParse(rawInput);
  if (!validation.success) {
    return {
      success: false,
      error: 'Invalid review settings parameters.',
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  const { reviewMode, requiredReviewsPerTeam, claimLockMinutes, blindReviewing, allowJudgeClaiming } =
    validation.data;

  const { error: updateErr } = await auth.supabase
    .from('competition_settings')
    .update({
      review_mode: reviewMode,
      required_reviews_per_team: requiredReviewsPerTeam,
      claim_lock_minutes: claimLockMinutes,
      blind_reviewing: blindReviewing,
      allow_judge_claiming: allowJudgeClaiming,
    })
    .eq('competition_id', auth.competitionId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to update review settings.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_REVIEW_SETTINGS',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: {
      review_mode: reviewMode,
      required_reviews_per_team: requiredReviewsPerTeam,
      claim_lock_minutes: claimLockMinutes,
      blind_reviewing: blindReviewing,
      allow_judge_claiming: allowJudgeClaiming,
    },
  });

  revalidatePath('/admin/judges');
  revalidatePath('/judge');
  return { success: true, message: 'Review workflow configuration updated successfully.' };
}

/**
 * Server Action for an evaluator (judge or admin) to claim a project for review.
 */
export async function claimSubmissionAction(teamId: string): Promise<JudgeActionResult> {
  const auth = await verifyEvaluatorUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { data, error } = await auth.supabase.rpc('fn_claim_submission', {
    p_team_id: teamId,
  });

  if (error) {
    return { success: false, error: error.message || 'Failed to claim project.' };
  }

  revalidatePath('/judge');
  revalidatePath(`/judge/evaluate/${teamId}`);
  return {
    success: true,
    message: 'Project claimed successfully. Your evaluation lock is active.',
    data,
  };
}

/**
 * Server Action for an evaluator (judge or admin) to release a claimed project.
 */
export async function releaseSubmissionAction(teamId: string): Promise<JudgeActionResult> {
  const auth = await verifyEvaluatorUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { data, error } = await auth.supabase.rpc('fn_release_submission', {
    p_team_id: teamId,
  });

  if (error) {
    return { success: false, error: error.message || 'Failed to release project claim.' };
  }

  revalidatePath('/judge');
  revalidatePath(`/judge/evaluate/${teamId}`);
  return {
    success: true,
    message: 'Project claim released. Other judges may now evaluate this project.',
    data,
  };
}

/**
 * Server Action to submit a comprehensive evaluation (all criteria scores + feedback) for a team.
 */
export async function submitEvaluationAction(
  teamId: string,
  scores: Array<{ criteriaId: string; score: number; notes?: string }>,
  feedback?: string
): Promise<JudgeActionResult> {
  const auth = await verifyEvaluatorUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const validation = submitEvaluationSchema.safeParse({ teamId, scores, feedback });
  if (!validation.success) {
    return {
      success: false,
      error: 'Invalid evaluation data.',
      fieldErrors: validation.error.flatten().fieldErrors,
    };
  }

  // 1. Fetch criteria to validate scores
  const { data: criteriaList, error: critErr } = await auth.supabase
    .from('score_criteria')
    .select('id, name, max_score')
    .eq('competition_id', auth.competitionId);

  if (critErr || !criteriaList || criteriaList.length === 0) {
    return { success: false, error: 'No scoring criteria defined for this competition.' };
  }

  const criteriaMap = new Map(criteriaList.map((c) => [c.id, c]));

  for (const s of scores) {
    const criterion = criteriaMap.get(s.criteriaId);
    if (!criterion) {
      return { success: false, error: `Invalid criterion ID: ${s.criteriaId}` };
    }
    if (s.score < 0 || s.score > criterion.max_score) {
      return {
        success: false,
        error: `Score for "${criterion.name}" must be between 0 and ${criterion.max_score}.`,
      };
    }
  }

  // 2. Upsert scores
  for (const s of scores) {
    const { error: scoreErr } = await auth.supabase.from('scores').upsert(
      {
        team_id: teamId,
        criteria_id: s.criteriaId,
        judge_id: auth.userId,
        score: s.score,
        notes: s.notes?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'team_id,criteria_id,judge_id' }
    );

    if (scoreErr) {
      return { success: false, error: scoreErr.message || 'Failed to save score.' };
    }
  }

  // 3. Update evaluation_assignments to 'completed'
  const { error: assignErr } = await auth.supabase.from('evaluation_assignments').upsert(
    {
      competition_id: auth.competitionId,
      team_id: teamId,
      judge_id: auth.userId,
      status: 'completed',
      completed_at: new Date().toISOString(),
      feedback: feedback?.trim() || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'team_id,judge_id' }
  );

  if (assignErr) {
    return { success: false, error: assignErr.message || 'Failed to record assignment completion.' };
  }

  // 4. Audit log
  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'COMPLETE_EVALUATION',
    entity: 'evaluation_assignments',
    entity_id: `${teamId}_${auth.userId}`,
    old_value: null,
    new_value: {
      team_id: teamId,
      scores_count: scores.length,
      feedback: feedback?.trim() || null,
    },
  });

  revalidatePath('/judge');
  revalidatePath(`/judge/evaluate/${teamId}`);
  revalidatePath('/admin/scores');
  revalidatePath('/leaderboard');

  return {
    success: true,
    message: 'Evaluation submitted successfully! The team review is marked as completed.',
  };
}
