import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import { CmsBrandingForm } from '@/components/admin/cms-branding-form';
import { Palette } from 'lucide-react';
import { AdminHelp } from '@/components/admin/admin-help';

export const dynamic = 'force-dynamic';

export default async function AdminCmsBrandingPage() {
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

  const { data: settings } = await supabase
    .from('competition_settings')
    .select('brand_colors, logos')
    .eq('competition_id', competitionId)
    .single();

  const brandColors = (settings?.brand_colors as Record<string, string>) || {};
  const logos = (settings?.logos as Record<string, string>) || {};

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Palette className="h-4 w-4" />
          <span>Design System</span>
        </div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Branding & Themes
          </h1>
          <AdminHelp id="branding" />
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Customize the visual identity, primary colors, and logo assets applied across public pages and the leader portal.
        </p>
      </div>

      <CmsBrandingForm initialColors={brandColors} initialLogos={logos} />
    </div>
  );
}
