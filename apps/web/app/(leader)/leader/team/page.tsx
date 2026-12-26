import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSupabase } from '@/lib/supabase-server';
import { MemberList, type RosterMember } from '@/components/leader/member-list';
import { Users, Info } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LeaderTeamPage() {
  const supabase = await getServerSupabase();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    redirect('/login');
  }

  // 1. Fetch leader's team
  const { data: team } = await supabase
    .from('teams')
    .select('id, name, leader_id, competition_id, status')
    .eq('leader_id', authData.user.id)
    .single();

  if (!team) {
    redirect('/register');
  }

  // 2. Fetch max members limit from settings
  const { data: settings } = await supabase
    .from('competition_settings')
    .select('max_members_per_team')
    .eq('competition_id', team.competition_id)
    .single();

  const maxMembers = settings?.max_members_per_team ?? 5;

  // 3. Fetch team members
  const { data: rawMembers } = await supabase
    .from('team_members')
    .select('id, full_name, email, role_title, is_leader, created_at')
    .eq('team_id', team.id)
    .order('is_leader', { ascending: false })
    .order('created_at', { ascending: true });

  const roster: RosterMember[] = (
    (rawMembers as Array<{
      id: string;
      full_name: string;
      email: string | null;
      role_title: string | null;
      is_leader: boolean;
      created_at: string;
    }> | null) || []
  ).map((m) => ({
    id: m.id,
    fullName: m.full_name,
    email: m.email,
    roleTitle: m.role_title,
    isLeader: Boolean(m.is_leader),
    createdAt: m.created_at,
  }));

  return (
    <div className="container mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="space-y-1.5 border-b pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Users className="h-4 w-4" />
          <span>Team Roster</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Manage Team Members</h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Configure the members of <span className="font-semibold text-foreground">{team.name}</span>. Teammates are recorded in the competition registry and will appear on the public roster and certificates.
        </p>
      </div>

      {/* Critical System Notice */}
      <div className="flex items-start gap-3 p-3.5 rounded-lg border bg-muted/40 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-semibold text-foreground">Member Account Policy:</span> Team members are registered as roster entries only and do not have platform passwords or accounts. As the team leader, you are responsible for uploading project submissions on behalf of your team.
        </div>
      </div>

      {/* Member List and Capacity Bar */}
      <MemberList members={roster} maxMembers={maxMembers} />
    </div>
  );
}
