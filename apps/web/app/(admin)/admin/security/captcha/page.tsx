import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import { SettingsCaptchaForm } from '@/components/admin/settings-captcha-form';
import { ShieldAlert } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminSecurityCaptchaPage() {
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
    .select('captcha_enabled, captcha_site_key')
    .eq('competition_id', competitionId)
    .single();

  const initialData = {
    captchaEnabled: settings?.captcha_enabled ?? false,
    captchaSiteKey: settings?.captcha_site_key || '',
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <ShieldAlert className="h-4 w-4" />
          <span>Bot Defense & Hardening</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          CAPTCHA Protection
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Protect public team leader registration endpoints from automated scripts, denial-of-service, and bot spam.
        </p>
      </div>

      <SettingsCaptchaForm initialData={initialData} />
    </div>
  );
}
