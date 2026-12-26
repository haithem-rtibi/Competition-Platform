import React from 'react';
import { getServerSupabase } from '../../../lib/supabase-server';
import { LoginForm } from '../../../components/public/login-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const supabase = await getServerSupabase();

  // Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  let captchaEnabled = false;
  let captchaSiteKey: string | null = null;

  if (competition) {
    const { data: settings } = await supabase
      .from('competition_settings')
      .select('captcha_enabled, captcha_site_key')
      .eq('competition_id', competition.id)
      .single();

    if (settings) {
      captchaEnabled = Boolean(settings.captcha_enabled);
      captchaSiteKey = settings.captcha_site_key;
    }
  }

  return (
    <div className="container mx-auto max-w-md px-4 py-16 sm:py-24">
      <LoginForm
        captchaEnabled={captchaEnabled}
        captchaSiteKey={captchaSiteKey}
      />
    </div>
  );
}
