import React from 'react';
import { getServerSupabase } from '../../lib/supabase-server';
import { BrandProvider } from '../../components/public/brand-provider';
import { Navbar } from '../../components/public/navbar';
import { Footer } from '../../components/public/footer';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await getServerSupabase();

  // Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id, name, org_id, status')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  let orgName = 'Competition Organization';
  let settings = null;
  let footerDescription: string | undefined = undefined;
  let footerText: string | undefined = undefined;

  if (competition) {
    const [orgRes, settingsRes, cmsRes] = await Promise.all([
      supabase.from('organizations').select('name').eq('id', competition.org_id).single(),
      supabase.from('competition_settings').select('*').eq('competition_id', competition.id).single(),
      supabase.from('cms_pages').select('content').eq('competition_id', competition.id).eq('page_key', 'landing').maybeSingle(),
    ]);

    if (orgRes.data) {
      orgName = orgRes.data.name;
    }
    if (settingsRes.data) {
      settings = settingsRes.data;
    }
    if (cmsRes.data?.content) {
      const cmsContent = cmsRes.data.content as { footerDescription?: string; footerText?: string };
      footerDescription = cmsContent.footerDescription;
      footerText = cmsContent.footerText;
    }
  }

  const compName = competition?.name || 'Competition Platform';
  const brandColors = (settings?.brand_colors as Record<string, string>) || null;
  const publicTeamsEnabled = settings?.public_teams_enabled ?? true;
  const registrationOpen = settings?.registration_status === 'open';
  const leaderboardEnabled = settings?.leaderboard_enabled ?? true;

  return (
    <BrandProvider brandColors={brandColors}>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar
          competitionName={compName}
          publicTeamsEnabled={publicTeamsEnabled}
          registrationOpen={registrationOpen}
          leaderboardEnabled={leaderboardEnabled}
        />
        <main className="flex-1">{children}</main>
        <Footer
          competitionName={compName}
          orgName={orgName}
          description={footerDescription}
          footerText={footerText}
        />
      </div>
    </BrandProvider>
  );
}
