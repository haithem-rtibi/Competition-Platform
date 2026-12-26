import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { TeamBoard } from '@/components/admin/team-board';
import { type BoardTeam } from '@/components/admin/team-column';
import { AdminHelp } from '@/components/admin/admin-help';
import { Button } from '@competition/ui';
import { Kanban, Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminTeamsPage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user and verify admin role
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;

  // 2. Fetch competition settings for max_members_per_team
  const { data: settings } = await supabase
    .from('competition_settings')
    .select('max_members_per_team')
    .eq('competition_id', competitionId)
    .single();

  const maxMembersPerTeam = settings?.max_members_per_team ?? 5;

  // 3. Fetch all teams for this competition
  const { data: rawTeams } = await supabase
    .from('teams')
    .select('id, name, status, leader_id')
    .eq('competition_id', competitionId)
    .order('created_at', { ascending: true });

  const teams = rawTeams || [];
  const teamIds = teams.map((t) => t.id);

  // 4. Fetch all members for these teams
  let rawMembers: Array<{
    id: string;
    team_id: string;
    full_name: string;
    email: string | null;
    role_title: string | null;
    is_leader: boolean;
    created_at: string;
  }> = [];

  if (teamIds.length > 0) {
    const { data: members } = await supabase
      .from('team_members')
      .select('id, team_id, full_name, email, role_title, is_leader, created_at')
      .in('team_id', teamIds)
      .order('is_leader', { ascending: false })
      .order('created_at', { ascending: true });

    if (members) {
      rawMembers = members;
    }
  }

  // 5. Build board teams structure
  const boardTeams: BoardTeam[] = teams.map((t) => {
    const teamMembers = rawMembers
      .filter((m) => m.team_id === t.id)
      .map((m) => ({
        id: m.id,
        fullName: m.full_name,
        email: m.email,
        roleTitle: m.role_title,
        isLeader: Boolean(m.is_leader),
      }));

    return {
      id: t.id,
      name: t.name,
      status: t.status as BoardTeam['status'],
      members: teamMembers,
    };
  });

  return (
    <div className="space-y-6 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Kanban className="h-4 w-4" />
            <span>Interactive Roster Board</span>
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Drag-and-Drop Team Board
            </h1>
            <AdminHelp id="max_members_per_team" />
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage participants and transfer teammates across teams with live atomic capacity validation.
          </p>
        </div>

        <Link href="/admin/members">
          <Button size="sm" variant="outline" className="gap-1.5 text-xs">
            <Users className="h-3.5 w-3.5" />
            <span>Open Member Roster</span>
          </Button>
        </Link>
      </div>

      {/* Board */}
      <TeamBoard
        initialTeams={boardTeams}
        maxMembersPerTeam={maxMembersPerTeam}
        competitionId={competitionId}
      />
    </div>
  );
}
