import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '../../../lib/supabase-server';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button } from '@competition/ui';
import { Users, Shield, Trophy, UserCheck, ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface TeamWithMembers {
  id: string;
  name: string;
  status: string;
  created_at: string;
  members: Array<{ id: string; full_name: string; role_title: string | null }>;
}

export default async function TeamsShowcasePage() {
  const supabase = await getServerSupabase();

  // Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id, name')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  let publicTeamsEnabled = true;
  let showTeamMembers = true;
  let registrationOpen = true;
  let confirmedTeams: TeamWithMembers[] = [];

  if (competition) {
    const { data: settings } = await supabase
      .from('competition_settings')
      .select('public_teams_enabled, registration_status, show_team_members')
      .eq('competition_id', competition.id)
      .single();

    if (settings) {
      publicTeamsEnabled = settings.public_teams_enabled;
      showTeamMembers = settings.show_team_members;
      registrationOpen = settings.registration_status === 'open';
    }

    if (publicTeamsEnabled) {
      const { data: teams } = await supabase
        .from('teams')
        .select('id, name, status, created_at')
        .eq('competition_id', competition.id)
        .eq('status', 'confirmed');

      if (teams && teams.length > 0) {
        const teamIds = teams.map((t) => t.id);
        const { data: allMembers } = await supabase
          .from('team_members')
          .select('id, team_id, full_name, role_title')
          .in('team_id', teamIds);

        const memberMap = new Map<string, Array<{ id: string; full_name: string; role_title: string | null }>>();
        (allMembers || []).forEach((m) => {
          const list = memberMap.get(m.team_id) || [];
          list.push({ id: m.id, full_name: m.full_name, role_title: m.role_title });
          memberMap.set(m.team_id, list);
        });

        confirmedTeams = teams.map((t) => ({
          id: t.id,
          name: t.name,
          status: t.status,
          created_at: t.created_at,
          members: memberMap.get(t.id) || [],
        }));
      }
    }
  }

  if (!publicTeamsEnabled) {
    return (
      <div className="container mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Shield className="h-6 w-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Teams Roster Private</h1>
        <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
          The public teams roster is currently disabled for this competition by the administration.
        </p>
        <div className="pt-2">
          <Button variant="outline" asChild>
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Trophy className="h-4 w-4" />
            <span>Participating Roster</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Confirmed Teams</h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Discover the verified teams competing in this tournament.
          </p>
        </div>

        {registrationOpen && (
          <Button asChild className="gap-2">
            <Link href="/register">
              <span>Register Your Team</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>

      {confirmedTeams.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <Users className="mx-auto h-10 w-10 text-muted-foreground opacity-50" />
          <h3 className="font-semibold text-lg">No Teams Confirmed Yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Teams are currently in the registration and verification phase. Check back soon!
          </p>
          {registrationOpen && (
            <div className="pt-2">
              <Button asChild>
                <Link href="/register">Be the First Team</Link>
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {confirmedTeams.map((team) => {
            const members = team.members;
            return (
              <Card key={team.id} className="border flex flex-col justify-between hover:border-primary/40 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="outline" className="text-xs font-medium text-primary border-primary/30">
                      Confirmed
                    </Badge>
                    <span className="text-xs text-muted-foreground font-mono">
                      {members.length} {members.length === 1 ? 'member' : 'members'}
                    </span>
                  </div>
                  <CardTitle className="text-xl font-bold tracking-tight">
                    {team.name}
                  </CardTitle>
                </CardHeader>

                {showTeamMembers && members.length > 0 && (
                  <CardContent className="pt-0">
                    <div className="space-y-1.5 pt-2 border-t">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Roster
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {members.map((m) => (
                          <div
                            key={m.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-muted/60 text-foreground"
                          >
                            <UserCheck className="h-3 w-3 text-muted-foreground" />
                            <span>{m.full_name}</span>
                            {m.role_title && (
                              <span className="text-[10px] text-muted-foreground">
                                ({m.role_title})
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
