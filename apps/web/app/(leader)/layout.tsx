import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSupabase } from '@/lib/supabase-server';
import { BrandProvider } from '@/components/public/brand-provider';
import { LeaderSidebar } from '@/components/leader/leader-sidebar';

export const dynamic = 'force-dynamic';

export default async function LeaderLayout({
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

  // 2. Fetch leader's team
  const { data: team, error: teamErr } = await supabase
    .from('teams')
    .select('id, name, competition_id, status')
    .eq('leader_id', authData.user.id)
    .maybeSingle();

  if (teamErr || !team) {
    // If user has admin role instead, route to admin
    const { data: roles } = await supabase
      .from('competition_roles')
      .select('role')
      .eq('user_id', authData.user.id);

    if (roles?.some((r) => r.role === 'admin')) {
      redirect('/admin');
    }

    // Otherwise redirect to register
    redirect('/register');
  }

  // 3. Fetch competition details & settings for branding
  const [{ data: competition }, { data: settings }] = await Promise.all([
    supabase
      .from('competitions')
      .select('name')
      .eq('id', team.competition_id)
      .single(),
    supabase
      .from('competition_settings')
      .select('brand_colors')
      .eq('competition_id', team.competition_id)
      .single(),
  ]);

  const brandColors = (settings?.brand_colors as Record<string, string>) || null;
  const competitionName = competition?.name || 'Active Tournament';

  return (
    <BrandProvider brandColors={brandColors}>
      <div className="flex flex-col lg:flex-row min-h-screen lg:h-screen lg:overflow-hidden bg-background text-foreground">
        <LeaderSidebar
          teamName={team.name}
          userEmail={authData.user.email || 'Leader'}
          competitionName={competitionName}
          teamStatus={team.status as 'confirmed' | 'pending' | 'rejected' | 'disabled'}
        />
        <main className="flex-1 w-full min-w-0 lg:h-full overflow-y-auto no-scrollbar p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </BrandProvider>
  );
}
