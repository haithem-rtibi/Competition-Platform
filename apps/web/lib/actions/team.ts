'use server';

import { revalidatePath } from 'next/cache';
import { getServerSupabase, getAdminSupabase } from '../supabase-server';

export interface TeamMemberActionState {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  memberId?: string;
}

/**
 * Adds a new team member to the authenticated leader's team.
 * CRITICAL: Team members are database records ONLY without authentication accounts or passwords.
 */
export async function addMemberAction(
  _prevState: TeamMemberActionState | null,
  formData: FormData
): Promise<TeamMemberActionState> {
  const fullName = String(formData.get('fullName') || '').trim();
  const email = formData.get('email') ? String(formData.get('email')).trim() : null;
  const roleTitle = formData.get('roleTitle') ? String(formData.get('roleTitle')).trim() : null;

  // Validation
  const fieldErrors: Record<string, string[]> = {};
  if (!fullName || fullName.length < 2) {
    fieldErrors.fullName = ['Full name must be at least 2 characters long.'];
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = ['Please provide a valid email address.'];
  }

  if (roleTitle && /leader/i.test(roleTitle)) {
    fieldErrors.roleTitle = ['A team can only have one Team Leader. Additional members must have a regular role.'];
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      error: 'Please fix the validation errors.',
      fieldErrors,
    };
  }

  const supabase = await getServerSupabase();
  const { data: authData, error: authErr } = await supabase.auth.getUser();

  if (authErr || !authData.user) {
    return {
      success: false,
      error: 'Authentication required. Please log in.',
    };
  }

  // Derive leader's team strictly server-side
  const { data: team, error: teamErr } = await supabase
    .from('teams')
    .select('id, competition_id, status')
    .eq('leader_id', authData.user.id)
    .single();

  if (teamErr || !team) {
    return {
      success: false,
      error: 'You do not lead an active team.',
    };
  }

  if (team.status === 'disabled' || team.status === 'rejected') {
    return {
      success: false,
      error: `Cannot add members to a ${team.status} team.`,
    };
  }

  // Check duplicate email within the team if email is provided
  if (email) {
    const { data: existingMember } = await supabase
      .from('team_members')
      .select('id')
      .eq('team_id', team.id)
      .eq('email', email)
      .maybeSingle();

    if (existingMember) {
      return {
        success: false,
        error: `A member with the email "${email}" already exists in your team.`,
        fieldErrors: {
          email: ['This email is already in your team roster.'],
        },
      };
    }
  }

  // Call atomic RPC fn_add_team_member
  const { data: newMemberId, error: rpcErr } = await supabase.rpc('fn_add_team_member', {
    p_team_id: team.id,
    p_full_name: fullName,
    p_email: email,
    p_role_title: roleTitle,
  });

  if (rpcErr) {
    return {
      success: false,
      error: rpcErr.message || 'Failed to add team member. Capacity limit may have been reached.',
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
          action: 'LEADER_ADD_MEMBER',
          entity: 'team_members',
          entity_id: newMemberId as string,
          old_value: null,
          new_value: {
            team_id: team.id,
            full_name: fullName,
            email,
            role_title: roleTitle,
          },
        });
      }
    }
  } catch (auditErr) {
    console.error('Non-critical audit log insertion failure:', auditErr);
  }

  revalidatePath('/leader/team');
  revalidatePath('/leader');

  return {
    success: true,
    memberId: newMemberId as string,
  };
}

/**
 * Updates an existing team member's details.
 */
export async function updateMemberAction(
  _prevState: TeamMemberActionState | null,
  formData: FormData
): Promise<TeamMemberActionState> {
  const memberId = String(formData.get('memberId') || '').trim();
  const fullName = String(formData.get('fullName') || '').trim();
  const email = formData.get('email') ? String(formData.get('email')).trim() : null;
  const roleTitle = formData.get('roleTitle') ? String(formData.get('roleTitle')).trim() : null;

  if (!memberId) {
    return { success: false, error: 'Member ID is missing.' };
  }

  if (!fullName || fullName.length < 2) {
    return {
      success: false,
      error: 'Full name must be at least 2 characters long.',
      fieldErrors: { fullName: ['Full name must be at least 2 characters long.'] },
    };
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      success: false,
      error: 'Please provide a valid email address.',
      fieldErrors: { email: ['Invalid email format.'] },
    };
  }

  const supabase = await getServerSupabase();
  const { data: authData, error: authErr } = await supabase.auth.getUser();

  if (authErr || !authData.user) {
    return { success: false, error: 'Authentication required.' };
  }

  // Verify leader owns the team containing this member
  const { data: team } = await supabase
    .from('teams')
    .select('id, competition_id')
    .eq('leader_id', authData.user.id)
    .single();

  if (!team) {
    return { success: false, error: 'Unauthorized: team not found.' };
  }

  // Check member status
  const { data: targetMember } = await supabase
    .from('team_members')
    .select('id, is_leader, full_name, email, role_title')
    .eq('id', memberId)
    .eq('team_id', team.id)
    .single();

  if (!targetMember) {
    return { success: false, error: 'Member not found in your team.' };
  }

  // If member is not leader, they cannot take the leader role
  if (!targetMember.is_leader && roleTitle && /leader/i.test(roleTitle)) {
    return {
      success: false,
      error: 'A team can only have one Team Leader. Additional members must have a regular role.',
      fieldErrors: { roleTitle: ['Cannot assign the Leader role to another member.'] },
    };
  }

  const effectiveRoleTitle = targetMember.is_leader ? (roleTitle || 'Team Leader') : (roleTitle || null);

  const { error: updateErr } = await supabase
    .from('team_members')
    .update({
      full_name: fullName,
      email: email || null,
      role_title: effectiveRoleTitle,
      updated_at: new Date().toISOString(),
    })
    .eq('id', memberId)
    .eq('team_id', team.id);

  if (updateErr) {
    return { success: false, error: updateErr.message || 'Failed to update member.' };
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
          action: 'LEADER_UPDATE_MEMBER',
          entity: 'team_members',
          entity_id: memberId,
          old_value: {
            full_name: targetMember.full_name,
            email: targetMember.email,
            role_title: targetMember.role_title,
          },
          new_value: {
            full_name: fullName,
            email: email || null,
            role_title: effectiveRoleTitle,
          },
        });
      }
    }
  } catch (auditErr) {
    console.error('Non-critical audit log insertion failure:', auditErr);
  }

  revalidatePath('/leader/team');
  return { success: true, memberId };
}

/**
 * Removes a team member from the leader's team.
 */
export async function removeMemberAction(
  memberId: string
): Promise<TeamMemberActionState> {
  if (!memberId) {
    return { success: false, error: 'Member ID is missing.' };
  }

  const supabase = await getServerSupabase();
  const { data: authData, error: authErr } = await supabase.auth.getUser();

  if (authErr || !authData.user) {
    return { success: false, error: 'Authentication required.' };
  }

  const { data: team } = await supabase
    .from('teams')
    .select('id, competition_id')
    .eq('leader_id', authData.user.id)
    .single();

  if (!team) {
    return { success: false, error: 'Unauthorized: team not found.' };
  }

  // Pre-check: Ensure target member is not a leader
  const { data: member } = await supabase
    .from('team_members')
    .select('is_leader, full_name, email')
    .eq('id', memberId)
    .eq('team_id', team.id)
    .maybeSingle();

  if (member?.is_leader) {
    return {
      success: false,
      error: 'Cannot remove the Team Leader from the team roster.',
    };
  }

  // Invoke atomic RPC fn_remove_team_member
  const { error: rpcErr } = await supabase.rpc('fn_remove_team_member', {
    p_team_id: team.id,
    p_member_id: memberId,
  });

  if (rpcErr) {
    return {
      success: false,
      error: rpcErr.message || 'Failed to remove team member.',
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
          action: 'LEADER_REMOVE_MEMBER',
          entity: 'team_members',
          entity_id: memberId,
          old_value: {
            team_id: team.id,
            full_name: member?.full_name,
            email: member?.email,
          },
          new_value: null,
        });
      }
    }
  } catch (auditErr) {
    console.error('Non-critical audit log insertion failure:', auditErr);
  }

  revalidatePath('/leader/team');
  revalidatePath('/leader');

  return { success: true };
}
