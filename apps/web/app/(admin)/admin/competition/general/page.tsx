import React from 'react';
import { cookies } from 'next/headers';
import { getServerSupabase } from '@/lib/supabase-server';
import { SettingsGeneralForm } from '@/components/admin/settings-general-form';
import { Settings } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCompetitionGeneralPage() {
  const supabase = await getServerSupabase();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;

  const cookieStore = await cookies();
  const cookieCompId = cookieStore.get('admin_competition_id')?.value;
  const matchedRole = roles.find((r) => r.competition_id === cookieCompId);
  const competitionId = matchedRole ? matchedRole.competition_id : roles[0].competition_id;

  const compIds = roles.map((r) => r.competition_id);
  const { data: allComps } = await supabase
    .from('competitions')
    .select('id, name, status, created_at')
    .in('id', compIds)
    .order('created_at', { ascending: false });

  const comp = allComps?.find((c) => c.id === competitionId) || null;
  const { data: compDetails } = await supabase
    .from('competitions')
    .select('description')
    .eq('id', competitionId)
    .single();

  const { data: settings } = await supabase
    .from('competition_settings')
    .select('max_teams, max_members_per_team')
    .eq('competition_id', competitionId)
    .single();

  const initialData = {
    competitionId,
    name: comp?.name || '',
    description: compDetails?.description || '',
    status: (comp?.status || 'active') as 'active' | 'completed' | 'archived' | 'draft',
    maxTeams: settings?.max_teams ?? 20,
    maxMembersPerTeam: settings?.max_members_per_team ?? 5,
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Settings className="h-4 w-4" />
          <span>Competition Configuration</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          General Settings & Lifecycle
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Configure competition name, status lifecycle, create new editions, and manage team capacity limits.
        </p>
      </div>

      <SettingsGeneralForm initialData={initialData} allCompetitions={allComps || []} />
    </div>
  );
}
