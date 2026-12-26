import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { Card, Badge, Button, Input } from '@competition/ui';
import { Users, Search, Kanban, Mail } from 'lucide-react';
import { FormattedDate } from '@/components/common/client-date';

export const dynamic = 'force-dynamic';

export default async function AdminMembersPage() {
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

  // Fetch teams map
  const { data: teams } = await supabase
    .from('teams')
    .select('id, name')
    .eq('competition_id', competitionId);

  const teamMap: Record<string, string> = {};
  const teamIds = (teams || []).map((t) => {
    teamMap[t.id] = t.name;
    return t.id;
  });

  let members: Array<{
    id: string;
    team_id: string;
    full_name: string;
    email: string | null;
    role_title: string | null;
    is_leader: boolean;
    created_at: string;
  }> = [];

  if (teamIds.length > 0) {
    const { data: rawMembers } = await supabase
      .from('team_members')
      .select('id, team_id, full_name, email, role_title, is_leader, created_at')
      .in('team_id', teamIds)
      .order('is_leader', { ascending: false })
      .order('full_name', { ascending: true });

    if (rawMembers) {
      members = rawMembers;
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Users className="h-4 w-4" />
            <span>Participant Directory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Member Roster
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Complete database directory of all registered team members across the competition.
          </p>
        </div>

        <Link href="/admin/teams">
          <Button size="sm" variant="outline" className="gap-1.5 text-xs">
            <Kanban className="h-3.5 w-3.5" />
            <span>Open DND Board</span>
          </Button>
        </Link>
      </div>

      {/* Roster Table */}
      <Card className="border bg-card/60 backdrop-blur overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <div className="text-xs font-semibold text-foreground">
            Showing {members.length} Total Participants
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
              <tr>
                <th className="py-3 px-4">Member Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role Title</th>
                <th className="py-3 px-4">Assigned Team</th>
                <th className="py-3 px-4">Registered Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground italic">
                    No participants registered in any team yet.
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-semibold text-foreground">
                      <div className="flex items-center gap-1.5">
                        <span>{m.full_name}</span>
                        {m.is_leader && (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-500/10 text-amber-600 border-amber-500/30 font-semibold">
                            Leader
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      {m.email ? (
                        <div className="flex items-center gap-1">
                          <Mail className="h-3 w-3 text-muted-foreground/70" />
                          <span>{m.email}</span>
                        </div>
                      ) : (
                        <span className="italic text-muted-foreground/60">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {m.role_title || <span className="italic text-muted-foreground/60">—</span>}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="outline" className="font-semibold text-xs">
                        {teamMap[m.team_id] || 'Unknown Team'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground/80 font-mono text-[11px]" suppressHydrationWarning>
                      <FormattedDate date={m.created_at} format="date" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
