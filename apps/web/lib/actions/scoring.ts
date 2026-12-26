'use server';

import { revalidatePath } from 'next/cache';
import { getServerSupabase } from '../supabase-server';
import type { Json } from '@competition/core';

export interface ScoringActionResult {
  success: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Verifies that the caller has 'admin' or 'judge' role for the competition.
 */
async function verifyScorerUser(specifiedCompId?: string) {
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
      error: 'Unauthorized: Evaluation privileges (judge or admin role) required.',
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
 * Verifies that the caller has 'admin' role specifically.
 */
async function verifyAdminOnlyUser(specifiedCompId?: string) {
  const supabase = await getServerSupabase();
  const { data: authData, error: authErr } = await supabase.auth.getUser();

  if (authErr || !authData.user) {
    return { authorized: false, error: 'Authentication required. Please sign in.' };
  }

  let query = supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (specifiedCompId) {
    query = query.eq('competition_id', specifiedCompId);
  }

  const { data: roles, error: rolesErr } = await query;

  if (rolesErr || !roles || roles.length === 0) {
    return {
      authorized: false,
      error: 'Unauthorized: Competition administrator role required.',
    };
  }

  const activeCompetitionId = specifiedCompId || roles[0].competition_id;

  return {
    authorized: true,
    userId: authData.user.id,
    competitionId: activeCompetitionId,
    supabase,
  };
}

/**
 * Submit or update a score for a team on a specific criterion.
 * Judges and admins are permitted.
 */
export async function submitScoreAction(
  teamId: string,
  criteriaId: string,
  scoreValue: number,
  notes?: string
): Promise<ScoringActionResult> {
  if (!teamId || !criteriaId || scoreValue === undefined || scoreValue === null) {
    return { success: false, error: 'Team ID, Criteria ID, and score are required.' };
  }

  const auth = await verifyScorerUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  // 1. Validate team belongs to this competition
  const { data: team, error: teamErr } = await auth.supabase
    .from('teams')
    .select('id, name, competition_id')
    .eq('id', teamId)
    .eq('competition_id', auth.competitionId)
    .single();

  if (teamErr || !team) {
    return { success: false, error: 'Team not found in this competition.' };
  }

  // 2. Validate criteria and score boundary
  const { data: criteria, error: critErr } = await auth.supabase
    .from('score_criteria')
    .select('id, name, max_score, weight')
    .eq('id', criteriaId)
    .eq('competition_id', auth.competitionId)
    .single();

  if (critErr || !criteria) {
    return { success: false, error: 'Scoring criterion not found.' };
  }

  if (scoreValue < 0 || scoreValue > criteria.max_score) {
    return {
      success: false,
      error: `Score must be between 0 and maximum allowable score (${criteria.max_score}).`,
    };
  }

  // 3. Check for existing score to capture old value for audit
  const { data: existingScore } = await auth.supabase
    .from('scores')
    .select('id, score, notes')
    .eq('team_id', teamId)
    .eq('criteria_id', criteriaId)
    .eq('judge_id', auth.userId)
    .maybeSingle();

  // 4. Upsert score atomically
  const { error: upsertErr } = await auth.supabase.from('scores').upsert(
    {
      team_id: teamId,
      criteria_id: criteriaId,
      judge_id: auth.userId,
      score: scoreValue,
      notes: notes?.trim() || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'team_id,criteria_id,judge_id' }
  );

  if (upsertErr) {
    return { success: false, error: upsertErr.message || 'Failed to record score.' };
  }

  // 5. Insert audit log
  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: existingScore ? 'UPDATE_SCORE' : 'SUBMIT_SCORE',
    entity: 'scores',
    entity_id: `${teamId}_${criteriaId}`,
    old_value: existingScore ? { score: existingScore.score, notes: existingScore.notes } : null,
    new_value: { score: scoreValue, notes: notes || null, team_name: team.name, criteria_name: criteria.name },
  });

  revalidatePath('/admin/scores');
  revalidatePath('/leaderboard');
  return { success: true, message: `Score saved for ${team.name} on "${criteria.name}".` };
}

/**
 * Upsert an evaluation criterion.
 * Restricted to administrators.
 */
export async function upsertCriteriaAction(criteria: {
  id?: string;
  name: string;
  description?: string;
  weight: number;
  max_score: number;
  display_order?: number;
}): Promise<ScoringActionResult> {
  const name = criteria.name?.trim();
  if (!name) {
    return { success: false, error: 'Criterion name is required.' };
  }

  if (criteria.weight <= 0) {
    return { success: false, error: 'Weight multiplier must be greater than 0.' };
  }

  if (criteria.max_score <= 0) {
    return { success: false, error: 'Maximum score must be greater than 0.' };
  }

  const auth = await verifyAdminOnlyUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  let criteriaId = criteria.id;

  if (criteriaId) {
    const { error: updateErr } = await auth.supabase
      .from('score_criteria')
      .update({
        name,
        description: criteria.description?.trim() || null,
        weight: criteria.weight,
        max_score: criteria.max_score,
        display_order: criteria.display_order ?? 0,
      })
      .eq('id', criteriaId)
      .eq('competition_id', auth.competitionId);

    if (updateErr) {
      if (updateErr.message?.includes('uq_comp_criteria_name')) {
        return { success: false, error: `A criterion named "${name}" already exists.` };
      }
      return { success: false, error: updateErr.message || 'Failed to update criterion.' };
    }
  } else {
    const { data: newCrit, error: insertErr } = await auth.supabase
      .from('score_criteria')
      .insert({
        competition_id: auth.competitionId,
        name,
        description: criteria.description?.trim() || null,
        weight: criteria.weight,
        max_score: criteria.max_score,
        display_order: criteria.display_order ?? 0,
      })
      .select('id')
      .single();

    if (insertErr || !newCrit) {
      if (insertErr?.message?.includes('uq_comp_criteria_name')) {
        return { success: false, error: `A criterion named "${name}" already exists.` };
      }
      return { success: false, error: insertErr?.message || 'Failed to create criterion.' };
    }
    criteriaId = newCrit.id;
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: criteria.id ? 'UPDATE_CRITERIA' : 'CREATE_CRITERIA',
    entity: 'score_criteria',
    entity_id: criteriaId as string,
    old_value: null,
    new_value: { name, weight: criteria.weight, max_score: criteria.max_score },
  });

  revalidatePath('/admin/scores/criteria');
  revalidatePath('/admin/scores');
  revalidatePath('/leaderboard');
  return { success: true, message: `Criterion "${name}" saved successfully.` };
}

/**
 * Delete an evaluation criterion.
 * Restricted to administrators.
 */
export async function deleteCriteriaAction(
  criteriaId: string
): Promise<ScoringActionResult> {
  const auth = await verifyAdminOnlyUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: delErr } = await auth.supabase
    .from('score_criteria')
    .delete()
    .eq('id', criteriaId)
    .eq('competition_id', auth.competitionId);

  if (delErr) {
    return { success: false, error: delErr.message || 'Failed to delete criterion.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'DELETE_CRITERIA',
    entity: 'score_criteria',
    entity_id: criteriaId,
    old_value: null,
    new_value: null,
  });

  revalidatePath('/admin/scores/criteria');
  revalidatePath('/admin/scores');
  revalidatePath('/leaderboard');
  return { success: true, message: 'Criterion deleted.' };
}

/**
 * Update Leaderboard Visibility & Winner Count Settings.
 * Restricted to administrators.
 */
export async function updateLeaderboardSettingsAction(
  formData: FormData
): Promise<ScoringActionResult> {
  const auth = await verifyAdminOnlyUser();
  if (!auth.authorized || !auth.supabase || !auth.userId || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const leaderboardEnabled = formData.get('leaderboardEnabled') === 'true';
  const winnerCount = parseInt(String(formData.get('winnerCount') || '3'), 10);
  const showScores = formData.get('showScores') === 'true';
  const showRanking = formData.get('showRanking') === 'true';
  const showTeamMembers = formData.get('showTeamMembers') === 'true';

  if (isNaN(winnerCount) || winnerCount < 1) {
    return { success: false, error: 'Winner count must be at least 1.' };
  }

  const { error: updateErr } = await auth.supabase
    .from('competition_settings')
    .update({
      leaderboard_enabled: leaderboardEnabled,
      winner_count: winnerCount,
      show_scores: showScores,
      show_ranking: showRanking,
      show_team_members: showTeamMembers,
    })
    .eq('competition_id', auth.competitionId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to update leaderboard settings.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_LEADERBOARD_SETTINGS',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: {
      leaderboard_enabled: leaderboardEnabled,
      winner_count: winnerCount,
      show_scores: showScores,
      show_ranking: showRanking,
      show_team_members: showTeamMembers,
    },
  });

  revalidatePath('/admin/leaderboard');
  revalidatePath('/leaderboard');
  return { success: true, message: 'Leaderboard settings updated successfully.' };
}
