'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { getServerSupabase, getAdminSupabase } from '../supabase-server';
import type { Json } from '@competition/core';
import { sanitizeSvg } from '../security/sanitize';

export interface AdminActionResult {
  success: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Server-side helper to verify that the calling user has an 'admin' role
 * for the given competition (or any active competition if competitionId is omitted).
 */
export async function verifyAdminUser(specifiedCompId?: string) {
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

  let activeCompetitionId = specifiedCompId;
  if (!activeCompetitionId) {
    try {
      const cookieStore = await cookies();
      const cookieCompId = cookieStore.get('admin_competition_id')?.value;
      if (cookieCompId && roles.some((r) => r.competition_id === cookieCompId)) {
        activeCompetitionId = cookieCompId;
      }
    } catch {
      // Ignore when running outside Next.js request context (e.g. Vitest unit tests)
    }
    if (!activeCompetitionId) {
      activeCompetitionId = roles[0].competition_id;
    }
  }

  return {
    authorized: true,
    userId: authData.user.id,
    competitionId: activeCompetitionId,
    supabase,
  };
}

/**
 * Move a member from one team to another.
 * Calls fn_move_team_member which derives auth.uid(), locks both teams FOR UPDATE,
 * validates capacity, and records MOVE_MEMBER audit log atomically.
 */
export async function moveMemberAction(
  memberId: string,
  sourceTeamId: string,
  destTeamId: string
): Promise<AdminActionResult> {
  if (!memberId || !sourceTeamId || !destTeamId) {
    return { success: false, error: 'Missing required parameters for member transfer.' };
  }

  if (sourceTeamId === destTeamId) {
    return { success: false, error: 'Source and destination teams must be different.' };
  }

  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  // Pre-check: Ensure target member is not a team leader
  const { data: member } = await auth.supabase
    .from('team_members')
    .select('is_leader, full_name')
    .eq('id', memberId)
    .maybeSingle();

  if (member?.is_leader) {
    return {
      success: false,
      error: 'Cannot move the Team Leader to another team. Leaders are permanently assigned to their team.',
    };
  }

  const { error: rpcErr } = await auth.supabase.rpc('fn_move_team_member', {
    p_member_id: memberId,
    p_source_team_id: sourceTeamId,
    p_dest_team_id: destTeamId,
  });

  if (rpcErr) {
    return {
      success: false,
      error: rpcErr.message || 'Failed to move team member. Capacity limit may have been reached.',
    };
  }

  revalidatePath('/admin/teams');
  revalidatePath('/admin/members');
  return { success: true, message: 'Member moved successfully.' };
}

/**
 * Add a member to any team directly from the admin board.
 * Calls fn_add_team_member which verifies admin role and team capacity.
 */
export async function addMemberAdminAction(
  teamId: string,
  fullName: string,
  email?: string,
  roleTitle?: string
): Promise<AdminActionResult> {
  const trimmedName = fullName?.trim();
  if (!trimmedName || trimmedName.length < 2) {
    return {
      success: false,
      error: 'Full name must be at least 2 characters long.',
      fieldErrors: { fullName: ['Full name must be at least 2 characters long.'] },
    };
  }

  if (roleTitle && /leader/i.test(roleTitle)) {
    return {
      success: false,
      error: 'A team can only have one Team Leader. Additional members must have a regular role.',
      fieldErrors: { roleTitle: ['A team can only have one Team Leader.'] },
    };
  }

  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: rpcErr } = await auth.supabase.rpc('fn_add_team_member', {
    p_team_id: teamId,
    p_full_name: trimmedName,
    p_email: email ? email.trim() : null,
    p_role_title: roleTitle ? roleTitle.trim() : null,
  });

  if (rpcErr) {
    return {
      success: false,
      error: rpcErr.message || 'Failed to add member. Team may be at maximum capacity.',
    };
  }

  revalidatePath('/admin/teams');
  revalidatePath('/admin/members');
  return { success: true, message: 'Member added to team.' };
}

/**
 * Remove a member from a team.
 * Calls fn_remove_team_member.
 */
export async function removeMemberAdminAction(
  teamId: string,
  memberId: string
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  // Pre-check: Ensure target member is not a team leader
  const { data: member } = await auth.supabase
    .from('team_members')
    .select('is_leader')
    .eq('id', memberId)
    .maybeSingle();

  if (member?.is_leader) {
    return {
      success: false,
      error: 'Cannot remove the Team Leader from the team roster.',
    };
  }

  const { error: rpcErr } = await auth.supabase.rpc('fn_remove_team_member', {
    p_team_id: teamId,
    p_member_id: memberId,
  });

  if (rpcErr) {
    return { success: false, error: rpcErr.message || 'Failed to remove member.' };
  }

  revalidatePath('/admin/teams');
  revalidatePath('/admin/members');
  return { success: true, message: 'Member removed from team.' };
}

/**
 * Confirm a pending team registration.
 */
export async function confirmTeamAction(teamId: string): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { data: team, error: teamErr } = await auth.supabase
    .from('teams')
    .select('id, name, status, leader_id')
    .eq('id', teamId)
    .single();

  if (teamErr || !team) {
    return { success: false, error: 'Team not found.' };
  }

  const { error: updateErr } = await auth.supabase
    .from('teams')
    .update({ status: 'confirmed' })
    .eq('id', teamId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to confirm team.' };
  }

  // Ensure leader email is confirmed in Auth so they can log in immediately
  if (team.leader_id) {
    try {
      const adminClient = getAdminSupabase();
      await adminClient.auth.admin.updateUserById(team.leader_id, {
        email_confirm: true,
      });
    } catch (e) {
      console.warn('Could not auto-confirm leader email on team confirmation:', e);
    }
  }

  // Audit log
  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'CONFIRM_TEAM',
    entity: 'teams',
    entity_id: teamId,
    old_value: { status: team.status },
    new_value: { status: 'confirmed' },
  });

  revalidatePath('/admin/registrations');
  revalidatePath('/admin/teams');
  revalidatePath('/admin');
  return { success: true, message: `Team "${team.name}" confirmed.` };
}

/**
 * Reject a pending or confirmed team registration.
 */
export async function rejectTeamAction(
  teamId: string,
  reason?: string
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { data: team, error: teamErr } = await auth.supabase
    .from('teams')
    .select('id, name, status')
    .eq('id', teamId)
    .single();

  if (teamErr || !team) {
    return { success: false, error: 'Team not found.' };
  }

  const { error: updateErr } = await auth.supabase
    .from('teams')
    .update({ status: 'rejected' })
    .eq('id', teamId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to reject team.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'REJECT_TEAM',
    entity: 'teams',
    entity_id: teamId,
    old_value: { status: team.status },
    new_value: { status: 'rejected', reason: reason || null },
  });

  revalidatePath('/admin/registrations');
  revalidatePath('/admin/teams');
  revalidatePath('/admin');
  return { success: true, message: `Team "${team.name}" rejected.` };
}

/**
 * Reopen a rejected or confirmed team back to pending status.
 */
export async function reopenTeamAction(teamId: string): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { data: team, error: teamErr } = await auth.supabase
    .from('teams')
    .select('id, name, status')
    .eq('id', teamId)
    .single();

  if (teamErr || !team) {
    return { success: false, error: 'Team not found.' };
  }

  const { error: updateErr } = await auth.supabase
    .from('teams')
    .update({ status: 'pending' })
    .eq('id', teamId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to reopen team.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'REOPEN_TEAM',
    entity: 'teams',
    entity_id: teamId,
    old_value: { status: team.status },
    new_value: { status: 'pending' },
  });

  revalidatePath('/admin/registrations');
  revalidatePath('/admin/teams');
  revalidatePath('/admin');
  return { success: true, message: `Team "${team.name}" reopened to pending status.` };
}

/**
 * Rename a team.
 */
export async function renameTeamAction(
  teamId: string,
  newName: string
): Promise<AdminActionResult> {
  const trimmed = newName?.trim();
  if (!trimmed || trimmed.length < 2) {
    return { success: false, error: 'Team name must be at least 2 characters long.' };
  }

  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { data: team, error: teamErr } = await auth.supabase
    .from('teams')
    .select('id, name')
    .eq('id', teamId)
    .single();

  if (teamErr || !team) {
    return { success: false, error: 'Team not found.' };
  }

  const { error: updateErr } = await auth.supabase
    .from('teams')
    .update({ name: trimmed })
    .eq('id', teamId);

  if (updateErr) {
    if (updateErr.message?.includes('duplicate key') || updateErr.message?.includes('uq_comp_team_name')) {
      return { success: false, error: `A team named "${trimmed}" already exists.` };
    }
    return { success: false, error: updateErr.message || 'Failed to rename team.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'RENAME_TEAM',
    entity: 'teams',
    entity_id: teamId,
    old_value: { name: team.name },
    new_value: { name: trimmed },
  });

  revalidatePath('/admin/teams');
  return { success: true, message: `Team renamed to "${trimmed}".` };
}

/**
 * Update General Competition Settings (name, description, max_teams, max_members_per_team).
 */
export async function updateGeneralSettingsAction(
  formData: FormData
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const compName = String(formData.get('name') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const maxTeams = parseInt(String(formData.get('maxTeams') || '20'), 10);
  const maxMembers = parseInt(String(formData.get('maxMembersPerTeam') || '5'), 10);

  if (!compName) {
    return { success: false, error: 'Competition name is required.' };
  }
  if (isNaN(maxTeams) || maxTeams < 1) {
    return { success: false, error: 'Max teams must be at least 1.' };
  }
  if (isNaN(maxMembers) || maxMembers < 1) {
    return { success: false, error: 'Max members per team must be at least 1.' };
  }

  // Update competition name/desc
  await auth.supabase
    .from('competitions')
    .update({ name: compName, description: description || null })
    .eq('id', auth.competitionId);

  // Update settings
  const { error: setErr } = await auth.supabase
    .from('competition_settings')
    .update({
      max_teams: maxTeams,
      max_members_per_team: maxMembers,
    })
    .eq('competition_id', auth.competitionId);

  if (setErr) {
    return { success: false, error: setErr.message || 'Failed to update settings.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_GENERAL_SETTINGS',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: { name: compName, max_teams: maxTeams, max_members_per_team: maxMembers },
  });

  revalidatePath('/admin/competition/general');
  revalidatePath('/admin');
  return { success: true, message: 'General settings updated.' };
}

/**
 * Update Registration Settings (status, deadline, timezone).
 */
export async function updateRegistrationSettingsAction(
  formData: FormData
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const status = String(formData.get('registrationStatus') || 'closed') as
    | 'closed'
    | 'open'
    | 'scheduled';
  const deadlineStr = formData.get('registrationDeadline')
    ? String(formData.get('registrationDeadline'))
    : null;
  const timezone = String(formData.get('registrationTimezone') || 'Africa/Tunis');

  const deadline = deadlineStr ? new Date(deadlineStr).toISOString() : null;

  const { error: setErr } = await auth.supabase
    .from('competition_settings')
    .update({
      registration_status: status,
      registration_deadline: deadline,
      registration_timezone: timezone,
    })
    .eq('competition_id', auth.competitionId);

  if (setErr) {
    return { success: false, error: setErr.message || 'Failed to update registration settings.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_REGISTRATION_SETTINGS',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: { registration_status: status, registration_deadline: deadline, registration_timezone: timezone },
  });

  revalidatePath('/admin/competition/registration');
  revalidatePath('/admin');
  revalidatePath('/register');
  return { success: true, message: 'Registration settings updated.' };
}

/**
 * Update Deadlines (submission deadline, submission timezone).
 */
export async function updateDeadlinesAction(
  formData: FormData
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const deadlineStr = formData.get('submissionDeadline')
    ? String(formData.get('submissionDeadline'))
    : null;
  const timezone = String(formData.get('submissionTimezone') || 'Africa/Tunis');

  const deadline = deadlineStr ? new Date(deadlineStr).toISOString() : null;

  const { error: setErr } = await auth.supabase
    .from('competition_settings')
    .update({
      submission_deadline: deadline,
      submission_timezone: timezone,
    })
    .eq('competition_id', auth.competitionId);

  if (setErr) {
    return { success: false, error: setErr.message || 'Failed to update submission deadline.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_SUBMISSION_DEADLINE',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: { submission_deadline: deadline, submission_timezone: timezone },
  });

  revalidatePath('/admin/competition/deadlines');
  revalidatePath('/admin');
  revalidatePath('/leader/submission');
  return { success: true, message: 'Submission deadline updated.' };
}

/**
 * Update Feature Flags.
 */
export async function updateFeatureFlagAction(
  key: string,
  enabled: boolean
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: flagErr } = await auth.supabase
    .from('feature_flags')
    .upsert(
      {
        competition_id: auth.competitionId,
        key,
        enabled,
      },
      { onConflict: 'competition_id,key' }
    );

  if (flagErr) {
    return { success: false, error: flagErr.message || 'Failed to update feature flag.' };
  }

  // Also update corresponding flag in competition_settings if present
  const updates: Partial<{
    leaderboard_enabled: boolean;
    public_teams_enabled: boolean;
    rules_enabled: boolean;
    announcements_enabled: boolean;
    maintenance_mode: boolean;
    captcha_enabled: boolean;
  }> = {};
  if (key === 'leaderboard') updates.leaderboard_enabled = enabled;
  else if (key === 'public_teams') updates.public_teams_enabled = enabled;
  else if (key === 'rules') updates.rules_enabled = enabled;
  else if (key === 'announcements') updates.announcements_enabled = enabled;
  else if (key === 'maintenance') updates.maintenance_mode = enabled;
  else if (key === 'captcha') updates.captcha_enabled = enabled;

  if (Object.keys(updates).length > 0) {
    await auth.supabase
      .from('competition_settings')
      .update(updates)
      .eq('competition_id', auth.competitionId);
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_FEATURE_FLAG',
    entity: 'feature_flags',
    entity_id: key,
    old_value: null,
    new_value: { key, enabled },
  });

  revalidatePath('/admin/competition/features');
  revalidatePath('/admin');
  return { success: true, message: `Flag "${key}" set to ${enabled ? 'enabled' : 'disabled'}.` };
}

/**
 * Update Branding (brand colors, logo URLs).
 */
export async function updateBrandingAction(
  brandColors: Record<string, string>,
  logos: Record<string, string>
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  // Security sanitization for SVG logos to prevent stored XSS
  const sanitizedLogos = { ...logos };
  if (
    sanitizedLogos.svg &&
    typeof sanitizedLogos.svg === 'string' &&
    (sanitizedLogos.svg.includes('<svg') || sanitizedLogos.svg.includes('<SVG'))
  ) {
    const sanitizeResult = sanitizeSvg(sanitizedLogos.svg);
    if (!sanitizeResult.valid) {
      return {
        success: false,
        error: sanitizeResult.error || 'Malicious or invalid SVG logo detected.',
      };
    }
    sanitizedLogos.svg = sanitizeResult.sanitized;
  }

  const { error: updateErr } = await auth.supabase
    .from('competition_settings')
    .update({
      brand_colors: brandColors as unknown as Json,
      logos: sanitizedLogos as unknown as Json,
    })
    .eq('competition_id', auth.competitionId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to update branding.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_BRANDING',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: { brand_colors: brandColors, logos },
  });

  revalidatePath('/admin/cms/branding');
  revalidatePath('/', 'layout');
  revalidatePath('/');
  return { success: true, message: 'Branding settings updated.' };
}

/**
 * Update CMS Page content (e.g. landing page JSON).
 */
export async function updateCmsPageAction(
  pageKey: string,
  content: Record<string, unknown>
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: upsertErr } = await auth.supabase
    .from('cms_pages')
    .upsert(
      {
        competition_id: auth.competitionId,
        page_key: pageKey,
        content: content as unknown as Json,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'competition_id,page_key' }
    );

  if (upsertErr) {
    return { success: false, error: upsertErr.message || 'Failed to save CMS page.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_CMS_PAGE',
    entity: 'cms_pages',
    entity_id: pageKey,
    old_value: null,
    new_value: content as unknown as Json,
  });

  revalidatePath(`/admin/cms/${pageKey}`);
  revalidatePath('/');
  return { success: true, message: 'CMS page saved successfully.' };
}

/**
 * Upsert a Rule.
 */
export async function upsertRuleAction(
  rule: {
    id?: string;
    title: string;
    content: string;
    display_order?: number;
    published?: boolean;
  }
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const title = rule.title?.trim();
  const content = rule.content?.trim();

  if (!title || !content) {
    return { success: false, error: 'Rule title and content are required.' };
  }

  let ruleId = rule.id;

  if (ruleId) {
    const { error: updateErr } = await auth.supabase
      .from('rules')
      .update({
        title,
        content,
        display_order: rule.display_order ?? 0,
        published: rule.published ?? true,
      })
      .eq('id', ruleId)
      .eq('competition_id', auth.competitionId);

    if (updateErr) {
      return { success: false, error: updateErr.message || 'Failed to update rule.' };
    }
  } else {
    const { data: newRule, error: insertErr } = await auth.supabase
      .from('rules')
      .insert({
        competition_id: auth.competitionId,
        title,
        content,
        display_order: rule.display_order ?? 0,
        published: rule.published ?? true,
      })
      .select('id')
      .single();

    if (insertErr || !newRule) {
      return { success: false, error: insertErr?.message || 'Failed to create rule.' };
    }
    ruleId = newRule.id;
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: rule.id ? 'UPDATE_RULE' : 'CREATE_RULE',
    entity: 'rules',
    entity_id: ruleId as string,
    old_value: null,
    new_value: { title, display_order: rule.display_order, published: rule.published },
  });

  revalidatePath('/admin/cms/rules');
  revalidatePath('/rules');
  revalidatePath('/leader/rules');
  return { success: true, message: 'Rule saved.' };
}

/**
 * Delete a Rule.
 */
export async function deleteRuleAction(ruleId: string): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: delErr } = await auth.supabase
    .from('rules')
    .delete()
    .eq('id', ruleId)
    .eq('competition_id', auth.competitionId);

  if (delErr) {
    return { success: false, error: delErr.message || 'Failed to delete rule.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'DELETE_RULE',
    entity: 'rules',
    entity_id: ruleId,
    old_value: null,
    new_value: null,
  });

  revalidatePath('/admin/cms/rules');
  revalidatePath('/rules');
  return { success: true, message: 'Rule deleted.' };
}

/**
 * Upsert an Announcement.
 */
export async function upsertAnnouncementAction(
  announcement: {
    id?: string;
    title: string;
    content: string;
    priority?: 'normal' | 'urgent';
    published?: boolean;
  }
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const title = announcement.title?.trim();
  const content = announcement.content?.trim();

  if (!title || !content) {
    return { success: false, error: 'Announcement title and content are required.' };
  }

  let annId = announcement.id;

  if (annId) {
    const { error: updateErr } = await auth.supabase
      .from('announcements')
      .update({
        title,
        content,
        priority: announcement.priority || 'normal',
        published: announcement.published ?? true,
      })
      .eq('id', annId)
      .eq('competition_id', auth.competitionId);

    if (updateErr) {
      return { success: false, error: updateErr.message || 'Failed to update announcement.' };
    }
  } else {
    const { data: newAnn, error: insertErr } = await auth.supabase
      .from('announcements')
      .insert({
        competition_id: auth.competitionId,
        title,
        content,
        priority: announcement.priority || 'normal',
        published: announcement.published ?? true,
      })
      .select('id')
      .single();

    if (insertErr || !newAnn) {
      return { success: false, error: insertErr?.message || 'Failed to create announcement.' };
    }
    annId = newAnn.id;
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: announcement.id ? 'UPDATE_ANNOUNCEMENT' : 'CREATE_ANNOUNCEMENT',
    entity: 'announcements',
    entity_id: annId as string,
    old_value: null,
    new_value: { title, priority: announcement.priority, published: announcement.published },
  });

  revalidatePath('/admin/cms/announcements');
  revalidatePath('/announcements');
  revalidatePath('/leader');
  return { success: true, message: 'Announcement saved.' };
}

/**
 * Delete an Announcement.
 */
export async function deleteAnnouncementAction(announcementId: string): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: delErr } = await auth.supabase
    .from('announcements')
    .delete()
    .eq('id', announcementId)
    .eq('competition_id', auth.competitionId);

  if (delErr) {
    return { success: false, error: delErr.message || 'Failed to delete announcement.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'DELETE_ANNOUNCEMENT',
    entity: 'announcements',
    entity_id: announcementId,
    old_value: null,
    new_value: null,
  });

  revalidatePath('/admin/cms/announcements');
  revalidatePath('/announcements');
  return { success: true, message: 'Announcement deleted.' };
}

/**
 * Upsert a Submission Field definition.
 */
export async function upsertSubmissionFieldAction(
  field: {
    id?: string;
    name: string;
    label: string;
    field_type: 'url' | 'text' | 'textarea' | 'file';
    required: boolean;
    display_order: number;
  }
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const name = field.name.trim().toLowerCase().replace(/\s+/g, '_');
  const label = field.label.trim();

  if (!name || !label) {
    return { success: false, error: 'Field name and label are required.' };
  }

  if (field.id) {
    const { error: updateErr } = await auth.supabase
      .from('submission_fields')
      .update({
        name,
        label,
        field_type: field.field_type,
        required: field.required,
        display_order: field.display_order,
      })
      .eq('id', field.id)
      .eq('competition_id', auth.competitionId);

    if (updateErr) {
      return { success: false, error: updateErr.message || 'Failed to update submission field.' };
    }
  } else {
    const { error: insertErr } = await auth.supabase
      .from('submission_fields')
      .insert({
        competition_id: auth.competitionId,
        name,
        label,
        field_type: field.field_type,
        required: field.required,
        display_order: field.display_order,
      });

    if (insertErr) {
      return { success: false, error: insertErr.message || 'Failed to create submission field.' };
    }
  }

  revalidatePath('/admin/competition/submission-fields');
  revalidatePath('/leader/submission');
  return { success: true, message: 'Submission field saved.' };
}

/**
 * Delete a Submission Field.
 */
export async function deleteSubmissionFieldAction(fieldId: string): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: delErr } = await auth.supabase
    .from('submission_fields')
    .delete()
    .eq('id', fieldId)
    .eq('competition_id', auth.competitionId);

  if (delErr) {
    return { success: false, error: delErr.message || 'Failed to delete submission field.' };
  }

  revalidatePath('/admin/competition/submission-fields');
  revalidatePath('/leader/submission');
  return { success: true, message: 'Submission field deleted.' };
}

/**
 * Update Turnstile CAPTCHA Settings.
 */
export async function updateCaptchaSettingsAction(
  enabled: boolean,
  siteKey?: string
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: setErr } = await auth.supabase
    .from('competition_settings')
    .update({
      captcha_enabled: enabled,
      captcha_site_key: siteKey?.trim() || null,
    })
    .eq('competition_id', auth.competitionId);

  if (setErr) {
    return { success: false, error: setErr.message || 'Failed to update CAPTCHA settings.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_CAPTCHA_SETTINGS',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: { captcha_enabled: enabled, captcha_site_key: siteKey },
  });

  revalidatePath('/admin/security/captcha');
  revalidatePath('/register');
  return { success: true, message: 'CAPTCHA security settings updated.' };
}

/**
 * Update/Reset a team leader's password directly from the admin console.
 */
export async function updateLeaderPasswordAction(
  leaderId: string,
  newPassword: string
): Promise<AdminActionResult> {
  if (!leaderId || !newPassword) {
    return { success: false, error: 'Leader ID and new password are required.' };
  }

  if (newPassword.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters long.' };
  }

  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  // Tenant isolation: the target user MUST be the leader of a team inside the
  // admin's active competition. The service-role client below bypasses RLS, so
  // this check is the only barrier against cross-competition account takeover.
  const { data: leaderTeam } = await auth.supabase
    .from('teams')
    .select('id')
    .eq('leader_id', leaderId)
    .eq('competition_id', auth.competitionId)
    .maybeSingle();

  if (!leaderTeam) {
    return {
      success: false,
      error: 'Unauthorized: target user is not a team leader in your competition.',
    };
  }

  const adminClient = getAdminSupabase();
  const { error: authErr } = await adminClient.auth.admin.updateUserById(leaderId, {
    password: newPassword,
    email_confirm: true,
  });

  if (authErr) {
    return { success: false, error: authErr.message || 'Failed to update leader password.' };
  }

  // Audit log
  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_LEADER_PASSWORD',
    entity: 'profiles',
    entity_id: leaderId,
    old_value: null,
    new_value: { note: 'Password updated by competition admin' },
  });

  revalidatePath('/admin/registrations');
  revalidatePath('/admin/teams');
  revalidatePath('/admin/members');

  return { success: true, message: 'Leader password updated successfully.' };
}

/**
 * Create a team and team leader directly from the admin dashboard.
 */
export async function adminCreateTeamAndLeaderAction(data: {
  teamName: string;
  fullName: string;
  email: string;
  password: string;
  status?: 'confirmed' | 'pending';
}): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { teamName, fullName, email, password, status = 'confirmed' } = data;

  if (!teamName?.trim() || !fullName?.trim() || !email?.trim() || !password) {
    return { success: false, error: 'All fields (Team Name, Full Name, Email, Password) are required.' };
  }

  if (password.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters long.' };
  }

  const adminClient = getAdminSupabase();
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedTeamName = teamName.trim();
  const trimmedFullName = fullName.trim();

  // 1. Check team name uniqueness
  const { data: existingTeam } = await adminClient
    .from('teams')
    .select('id')
    .eq('competition_id', auth.competitionId)
    .ilike('name', trimmedTeamName)
    .maybeSingle();

  if (existingTeam) {
    return { success: false, error: `Team name "${trimmedTeamName}" is already taken.` };
  }

  // 2. Create Auth User with email_confirm = true
  const { data: authUser, error: authErr } = await adminClient.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: trimmedFullName,
    },
  });

  if (authErr || !authUser.user) {
    return { success: false, error: authErr?.message || 'Failed to create user account.' };
  }

  const userId = authUser.user.id;

  // 3. Provision via fn_register_team_leader RPC
  const { data: teamId, error: rpcErr } = await adminClient.rpc('fn_register_team_leader', {
    p_user_id: userId,
    p_competition_id: auth.competitionId,
    p_full_name: trimmedFullName,
    p_team_name: trimmedTeamName,
  });

  if (rpcErr) {
    await adminClient.auth.admin.deleteUser(userId);
    return { success: false, error: rpcErr.message || 'Failed to register team in database.' };
  }

  // 4. Update team status if admin specified 'confirmed'
  if (status === 'confirmed' && teamId) {
    await adminClient
      .from('teams')
      .update({ status: 'confirmed' })
      .eq('id', teamId);
  }

  // 5. Audit log
  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'ADMIN_CREATE_TEAM_LEADER',
    entity: 'teams',
    entity_id: String(teamId),
    old_value: null,
    new_value: { team_name: trimmedTeamName, email: normalizedEmail, leader_id: userId, status },
  });

  revalidatePath('/admin/registrations');
  revalidatePath('/admin/teams');
  revalidatePath('/admin/members');
  revalidatePath('/admin');

  return {
    success: true,
    message: `Team "${trimmedTeamName}" and leader account created successfully.`,
  };
}

/**
 * Upsert an Organizing Committee member.
 */
export async function upsertOrganizerAction(organizer: {
  id?: string;
  first_name: string;
  last_name: string;
  role_title: string;
  email?: string | null;
  photo_url?: string | null;
  bio_markdown?: string | null;
  display_order?: number;
  published?: boolean;
}): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const firstName = organizer.first_name?.trim();
  const lastName = organizer.last_name?.trim();
  const roleTitle = organizer.role_title?.trim();

  if (!firstName || !lastName || !roleTitle) {
    return { success: false, error: 'First name, last name, and role title are required.' };
  }

  let organizerId = organizer.id;

  if (organizerId) {
    const { error: updateErr } = await auth.supabase
      .from('competition_organizers')
      .update({
        first_name: firstName,
        last_name: lastName,
        role_title: roleTitle,
        email: organizer.email?.trim() || null,
        photo_url: organizer.photo_url?.trim() || null,
        bio_markdown: organizer.bio_markdown?.trim() || null,
        display_order: organizer.display_order ?? 0,
        published: organizer.published ?? true,
      })
      .eq('id', organizerId)
      .eq('competition_id', auth.competitionId);

    if (updateErr) {
      return { success: false, error: updateErr.message || 'Failed to update organizer.' };
    }
  } else {
    const { data: newOrg, error: insertErr } = await auth.supabase
      .from('competition_organizers')
      .insert({
        competition_id: auth.competitionId,
        first_name: firstName,
        last_name: lastName,
        role_title: roleTitle,
        email: organizer.email?.trim() || null,
        photo_url: organizer.photo_url?.trim() || null,
        bio_markdown: organizer.bio_markdown?.trim() || null,
        display_order: organizer.display_order ?? 0,
        published: organizer.published ?? true,
      })
      .select('id')
      .single();

    if (insertErr || !newOrg) {
      return { success: false, error: insertErr?.message || 'Failed to create organizer.' };
    }
    organizerId = newOrg.id;
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: organizer.id ? 'UPDATE_ORGANIZER' : 'CREATE_ORGANIZER',
    entity: 'competition_organizers',
    entity_id: String(organizerId),
    old_value: null,
    new_value: { firstName, lastName, roleTitle },
  });

  revalidatePath('/admin/cms/committee');
  revalidatePath('/');
  return { success: true, message: 'Organizer saved successfully.' };
}

/**
 * Delete an Organizing Committee member.
 */
export async function deleteOrganizerAction(organizerId: string): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const { error: deleteErr } = await auth.supabase
    .from('competition_organizers')
    .delete()
    .eq('id', organizerId)
    .eq('competition_id', auth.competitionId);

  if (deleteErr) {
    return { success: false, error: deleteErr.message || 'Failed to delete organizer.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'DELETE_ORGANIZER',
    entity: 'competition_organizers',
    entity_id: organizerId,
    old_value: null,
    new_value: null,
  });

  revalidatePath('/admin/cms/committee');
  revalidatePath('/');
  return { success: true, message: 'Organizer deleted.' };
}

/**
 * Upload organizer avatar photo to public 'organizers' storage bucket.
 */
export async function uploadOrganizerPhotoAction(
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return { success: false, error: 'No file provided.' };
  }

  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!validTypes.includes(file.type)) {
    return { success: false, error: 'Invalid file format. Please upload JPEG, PNG, WEBP, or GIF.' };
  }

  if (file.size > 5 * 1024 * 1024) {
    return { success: false, error: 'File size exceeds 5MB limit.' };
  }

  const fileExt = file.name.split('.').pop() || 'png';
  const filePath = `${auth.competitionId}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

  const { error: uploadErr } = await auth.supabase.storage
    .from('organizers')
    .upload(filePath, file, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadErr) {
    return { success: false, error: uploadErr.message || 'Failed to upload image.' };
  }

  const { data: publicData } = auth.supabase.storage
    .from('organizers')
    .getPublicUrl(filePath);

  return { success: true, url: publicData.publicUrl };
}

/**
 * Upload branding logo or icon to public 'branding' storage bucket.
 * Enforces SVG sanitization against XXE and stored XSS.
 */
export async function uploadBrandingAssetAction(
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const file = formData.get('file') as File | null;
  const assetType = String(formData.get('assetType') || 'logo');
  if (!file) {
    return { success: false, error: 'No file provided.' };
  }

  const validTypes = [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
    'image/x-icon',
    'image/vnd.microsoft.icon',
  ];
  const isSvg = file.type === 'image/svg+xml' || file.name.endsWith('.svg');
  if (!validTypes.includes(file.type) && !isSvg) {
    return {
      success: false,
      error: 'Invalid file format. Please upload PNG, JPEG, WEBP, SVG, or ICO.',
    };
  }

  if (file.size > 5 * 1024 * 1024) {
    return { success: false, error: 'File size exceeds 5MB limit.' };
  }

  const fileExt = isSvg ? 'svg' : file.name.split('.').pop() || 'png';
  const filePath = `${auth.competitionId}/${assetType}-${Date.now()}.${fileExt}`;

  let uploadBody: File | Blob = file;
  let contentType = file.type || 'image/png';

  if (isSvg) {
    const rawSvg = await file.text();
    const sanitizeResult = sanitizeSvg(rawSvg);
    if (!sanitizeResult.valid || !sanitizeResult.sanitized) {
      return {
        success: false,
        error: sanitizeResult.error || 'Malicious or invalid SVG file detected.',
      };
    }
    uploadBody = new Blob([sanitizeResult.sanitized], { type: 'image/svg+xml' });
    contentType = 'image/svg+xml';
  }

  const { error: uploadErr } = await auth.supabase.storage
    .from('branding')
    .upload(filePath, uploadBody, {
      contentType,
      upsert: true,
    });

  if (uploadErr) {
    return { success: false, error: uploadErr.message || 'Failed to upload branding asset.' };
  }

  const { data: publicData } = auth.supabase.storage
    .from('branding')
    .getPublicUrl(filePath);

  return { success: true, url: publicData.publicUrl };
}

/**
 * Unified Schedule & Deadlines action:
 * Atomically updates registration status, registration deadline, submission deadline,
 * and synchronizes the canonical timezone across both.
 */
export async function updateScheduleSettingsAction(
  formData: FormData
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const status = String(formData.get('registrationStatus') || 'open');
  const regDeadlineStr = formData.get('registrationDeadline')
    ? String(formData.get('registrationDeadline'))
    : null;
  const subDeadlineStr = formData.get('submissionDeadline')
    ? String(formData.get('submissionDeadline'))
    : null;
  const timezone = String(formData.get('timezone') || 'Africa/Tunis');

  const regDeadline = regDeadlineStr ? new Date(regDeadlineStr).toISOString() : null;
  const subDeadline = subDeadlineStr ? new Date(subDeadlineStr).toISOString() : null;

  const { error: updateErr } = await auth.supabase
    .from('competition_settings')
    .update({
      registration_status: status as 'open' | 'closed' | 'scheduled',
      registration_deadline: regDeadline,
      registration_timezone: timezone,
      submission_deadline: subDeadline,
      submission_timezone: timezone,
    })
    .eq('competition_id', auth.competitionId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to update schedule settings.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: auth.competitionId,
    actor_id: auth.userId,
    action: 'UPDATE_COMPETITION_SCHEDULE',
    entity: 'competition_settings',
    entity_id: auth.competitionId,
    old_value: null,
    new_value: {
      registration_status: status,
      registration_deadline: regDeadline,
      submission_deadline: subDeadline,
      timezone,
    },
  });

  revalidatePath('/admin/competition/schedule');
  revalidatePath('/admin/competition/registration');
  revalidatePath('/admin/competition/deadlines');
  revalidatePath('/admin');
  revalidatePath('/register');
  revalidatePath('/leader/submission');
  revalidatePath('/');

  return { success: true, message: 'Competition schedule and deadlines updated successfully.' };
}

/**
 * Update the competition status (active, completed, archived, draft).
 */
export async function updateCompetitionStatusAction(
  status: 'active' | 'completed' | 'archived' | 'draft',
  competitionId?: string
): Promise<AdminActionResult> {
  const auth = await verifyAdminUser(competitionId);
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const targetId = competitionId || auth.competitionId;

  // Get current status
  const { data: comp } = await auth.supabase
    .from('competitions')
    .select('status, name')
    .eq('id', targetId)
    .single();

  const { error: updateErr } = await auth.supabase
    .from('competitions')
    .update({ status })
    .eq('id', targetId);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to update competition status.' };
  }

  await auth.supabase.from('audit_logs').insert({
    competition_id: targetId,
    actor_id: auth.userId,
    action: 'UPDATE_COMPETITION_STATUS',
    entity: 'competitions',
    entity_id: targetId,
    old_value: { status: comp?.status },
    new_value: { status },
  });

  revalidatePath('/admin/competition/general');
  revalidatePath('/admin');
  revalidatePath('/');
  return { success: true, message: `Competition status updated to "${status}".` };
}

/**
 * Switch the active competition managed in the Admin Console.
 */
export async function switchCompetitionAction(
  competitionId: string
): Promise<AdminActionResult> {
  const supabase = await getServerSupabase();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) {
    return { success: false, error: 'Authentication required. Please sign in.' };
  }

  // Verify the user is an admin for the target competition
  const { data: role } = await supabase
    .from('competition_roles')
    .select('role')
    .eq('user_id', authData.user.id)
    .eq('competition_id', competitionId)
    .eq('role', 'admin')
    .maybeSingle();

  if (!role) {
    return { success: false, error: 'Unauthorized: You are not an administrator for this competition.' };
  }

  try {
    const cookieStore = await cookies();
    cookieStore.set('admin_competition_id', competitionId, {
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      sameSite: 'lax',
    });
  } catch {
    // Ignore when invoked outside Next.js request context
  }

  revalidatePath('/admin');
  revalidatePath('/admin/competition/general');
  return { success: true, message: 'Switched active competition view.' };
}

/**
 * Create a brand new competition edition.
 * Isolates data completely with a new competition UUID, fresh settings, cms landing page,
 * and assigns current user as the administrator.
 */
export async function createCompetitionAction(
  formData: FormData
): Promise<AdminActionResult & { newCompetitionId?: string }> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId || !auth.userId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const name = String(formData.get('name') || '').trim();
  let slug = String(formData.get('slug') || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const description = String(formData.get('description') || '').trim();
  const archiveCurrent = formData.get('archiveCurrent') === 'true' || formData.get('archiveCurrent') === 'on';

  if (!name) {
    return { success: false, error: 'Competition name is required.' };
  }

  if (!slug) {
    slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `competition-${Date.now()}`;
  }

  // Get organization id from current competition
  const { data: currentComp } = await auth.supabase
    .from('competitions')
    .select('org_id')
    .eq('id', auth.competitionId)
    .single();

  if (!currentComp?.org_id) {
    return { success: false, error: 'Could not determine parent organization.' };
  }

  const adminClient = getAdminSupabase();

  // If archiveCurrent is requested, set the current competition to archived
  if (archiveCurrent) {
    await adminClient
      .from('competitions')
      .update({ status: 'archived' })
      .eq('id', auth.competitionId);
  }

  // Check slug uniqueness
  const { data: existingSlug } = await adminClient
    .from('competitions')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (existingSlug) {
    slug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  // 1. Create the new competition
  const { data: newComp, error: createErr } = await adminClient
    .from('competitions')
    .insert({
      org_id: currentComp.org_id,
      name,
      slug,
      description: description || null,
      status: 'active',
    })
    .select()
    .single();

  if (createErr || !newComp) {
    return { success: false, error: createErr?.message || 'Failed to create new competition.' };
  }

  // 2. Assign current user as admin in competition_roles
  await adminClient.from('competition_roles').insert({
    competition_id: newComp.id,
    user_id: auth.userId,
    role: 'admin',
  });

  // 3. Provision default competition_settings
  await adminClient.from('competition_settings').insert({
    competition_id: newComp.id,
    max_teams: 20,
    max_members_per_team: 5,
    registration_status: 'open',
    leaderboard_enabled: true,
    public_teams_enabled: true,
    rules_enabled: true,
    announcements_enabled: true,
    maintenance_mode: false,
    captcha_enabled: true,
  });

  // 4. Provision default cms_pages (landing)
  await adminClient.from('cms_pages').insert({
    competition_id: newComp.id,
    page_key: 'landing',
    content: {
      heroTitle: name,
      heroSubtitle: description || 'The premier university engineering competition.',
    },
  });

  // 5. Audit log
  await adminClient.from('audit_logs').insert({
    competition_id: newComp.id,
    actor_id: auth.userId,
    action: 'CREATE_COMPETITION',
    entity: 'competitions',
    entity_id: newComp.id,
    old_value: null,
    new_value: { name, slug, status: 'active', archivedPrevious: archiveCurrent ? auth.competitionId : null },
  });

  // 6. Switch the admin session to the new competition
  try {
    const cookieStore = await cookies();
    cookieStore.set('admin_competition_id', newComp.id, {
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
      sameSite: 'lax',
    });
  } catch {
    // Ignore when invoked outside Next.js request context
  }

  revalidatePath('/admin');
  revalidatePath('/admin/competition/general');
  revalidatePath('/');

  return {
    success: true,
    message: `Competition "${name}" created successfully and set to active!`,
    newCompetitionId: newComp.id,
  };
}

/**
 * Purges audit logs for the active competition edition.
 * Restricted strictly to verified competition administrators.
 * Can purge all logs or records older than a specified number of days.
 * Emits an immutable audit record documenting the purge action.
 */
export async function purgeAuditLogsAction(options?: {
  olderThanDays?: number;
}): Promise<AdminActionResult> {
  const auth = await verifyAdminUser();
  if (!auth.authorized || !auth.supabase || !auth.competitionId) {
    return { success: false, error: auth.error || 'Unauthorized' };
  }

  const adminClient = getAdminSupabase();
  let query = adminClient
    .from('audit_logs')
    .delete()
    .eq('competition_id', auth.competitionId);

  let cutoffDate: string | null = null;
  if (options?.olderThanDays && options.olderThanDays > 0) {
    const d = new Date();
    d.setDate(d.getDate() - options.olderThanDays);
    cutoffDate = d.toISOString();
    query = query.lt('created_at', cutoffDate);
  }

  const { error: deleteErr } = await query;
  if (deleteErr) {
    return { success: false, error: deleteErr.message || 'Failed to purge audit logs.' };
  }

  // Record an immutable audit log of the purge operation
  try {
    await adminClient.from('audit_logs').insert({
      competition_id: auth.competitionId,
      actor_id: auth.userId,
      action: 'PURGE_AUDIT_LOGS',
      entity: 'audit_logs',
      entity_id: auth.competitionId,
      old_value: null,
      new_value: {
        purged_by: auth.userId,
        older_than_days: options?.olderThanDays ?? 'all',
        cutoff_date: cutoffDate,
        purged_at: new Date().toISOString(),
      },
    });
  } catch (logErr) {
    console.error('Non-critical purge audit log record failed:', logErr);
  }

  revalidatePath('/admin/security/audit-logs');
  return {
    success: true,
    message: options?.olderThanDays
      ? `Audit logs older than ${options.olderThanDays} days have been purged successfully.`
      : 'All historical audit logs have been purged successfully.',
  };
}

