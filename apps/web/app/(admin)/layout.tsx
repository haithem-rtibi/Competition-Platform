import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getServerSupabase } from '@/lib/supabase-server';
import { BrandProvider } from '@/components/public/brand-provider';
import { AdminSidebar } from '@/components/admin/admin-sidebar';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await getServerSupabase();

  // 1. Authenticate user
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr || !authData.user) {
    redirect('/login');
  }

  // 2. Verify competition admin role
  const { data: roles, error: rolesErr } = await supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (rolesErr || !roles || roles.length === 0) {
    // If user is a leader, redirect to leader portal
    const { data: leaderTeam } = await supabase
      .from('teams')
      .select('id')
      .eq('leader_id', authData.user.id)
      .maybeSingle();

    if (leaderTeam) {
      redirect('/leader');
    }

    // Otherwise redirect to login
    redirect('/login');
  }

  // 3. Resolve active competition based on cookie or primary role
  const cookieStore = await cookies();
  const cookieCompId = cookieStore.get('admin_competition_id')?.value;
  const matchedRole = roles.find((r) => r.competition_id === cookieCompId);
  const activeCompetitionId = matchedRole ? matchedRole.competition_id : roles[0].competition_id;

  const compIds = roles.map((r) => r.competition_id);
  const { data: allCompetitions } = await supabase
    .from('competitions')
    .select('id, name, status')
    .in('id', compIds)
    .order('created_at', { ascending: false });

  const competition = allCompetitions?.find((c) => c.id === activeCompetitionId) || null;

  const { data: settings } = await supabase
    .from('competition_settings')
    .select('brand_colors')
    .eq('competition_id', activeCompetitionId)
    .single();

  const brandColors = (settings?.brand_colors as Record<string, string>) || null;
  const competitionName = competition?.name || 'Active Competition';

  return (
    <BrandProvider brandColors={brandColors}>
      <div className="flex flex-col lg:flex-row min-h-screen lg:h-screen lg:overflow-hidden bg-background text-foreground">
        <AdminSidebar
          competitionName={competitionName}
          userEmail={authData.user.email || 'Admin'}
          competitions={allCompetitions || []}
          activeCompetitionId={activeCompetitionId}
        />
        <main className="flex-1 w-full min-w-0 lg:h-full overflow-y-auto no-scrollbar p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </BrandProvider>
  );
}
