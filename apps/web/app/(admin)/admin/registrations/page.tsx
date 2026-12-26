import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  RegistrationQueue,
  type QueueTeamItem,
} from '@/components/admin/registration-queue';
import { UserCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminRegistrationsPage() {
  const supabase = await getServerSupabase();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;

  // Fetch teams and their leader profile info
  const { data: rawTeams } = await supabase
    .from('teams')
    .select('id, name, status, created_at, leader_id')
    .eq('competition_id', competitionId)
    .order('created_at', { ascending: false });

  const teams = rawTeams || [];
  const leaderIds = teams.map((t) => t.leader_id);

  let profileMap: Record<string, { fullName: string; email: string }> = {};

  if (leaderIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', leaderIds);

    if (profiles) {
      profiles.forEach((p) => {
        profileMap[p.id] = { fullName: p.full_name, email: p.email };
      });
    }
  }

  // Also query team_members for leaders as a rock-solid fallback
  const teamIds = teams.map((t) => t.id);
  const memberMap: Record<string, { fullName: string; email: string }> = {};
  if (teamIds.length > 0) {
    const { data: members } = await supabase
      .from('team_members')
      .select('team_id, full_name, email, role_title')
      .in('team_id', teamIds);

    if (members) {
      members.forEach((m) => {
        if (!memberMap[m.team_id] || m.role_title?.toLowerCase().includes('leader')) {
          memberMap[m.team_id] = { fullName: m.full_name, email: m.email || '' };
        }
      });
    }
  }

  const queueItems: QueueTeamItem[] = teams.map((t) => {
    const prof = profileMap[t.leader_id];
    const memb = memberMap[t.id];
    return {
      id: t.id,
      name: t.name,
      status: t.status as QueueTeamItem['status'],
      createdAt: t.created_at,
      leaderId: t.leader_id,
      leaderName: prof?.fullName || memb?.fullName || 'Unknown Leader',
      leaderEmail: prof?.email || memb?.email || '',
    };
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <UserCheck className="h-4 w-4" />
          <span>Application Processing</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Registration Approvals
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Review, confirm, or reject team leader signups submitted through the public registration portal.
        </p>
      </div>

      {/* Queue Component */}
      <RegistrationQueue initialTeams={queueItems} competitionId={competitionId} />
    </div>
  );
}
