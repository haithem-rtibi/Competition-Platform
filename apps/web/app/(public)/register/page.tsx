import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '../../../lib/supabase-server';
import { RegisterForm } from '../../../components/public/register-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '@competition/ui';
import { AlertCircle, Clock } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const supabase = await getServerSupabase();

  // Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id, name, status')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  if (!competition) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-20 text-center">
        <Card className="p-8 space-y-4">
          <AlertCircle className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="text-xl font-bold">No Active Competition</h2>
          <p className="text-sm text-muted-foreground">
            There is currently no active competition open for registration.
          </p>
          <Button asChild>
            <Link href="/">Back to Home</Link>
          </Button>
        </Card>
      </div>
    );
  }

  // Fetch competition settings
  const { data: settings } = await supabase
    .from('competition_settings')
    .select('*')
    .eq('competition_id', competition.id)
    .single();

  const regStatus = settings?.registration_status || 'closed';
  const deadline = settings?.registration_deadline ? new Date(settings.registration_deadline) : null;
  const isPastDeadline = deadline ? new Date() > deadline : false;
  const isRegistrationClosed = regStatus !== 'open' || isPastDeadline;

  if (isRegistrationClosed) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-20">
        <Card className="p-8 text-center space-y-4 border shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Clock className="h-6 w-6" />
          </div>
          <CardHeader className="p-0 space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight">Registration Closed</CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              {isPastDeadline
                ? `The registration deadline for ${competition.name} has expired.`
                : `Registration for ${competition.name} is currently ${regStatus}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 pt-2 space-y-3">
            <p className="text-xs text-muted-foreground">
              If you have already registered a team, you can sign in to view your team portal.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
              <Button asChild>
                <Link href="/login">Sign In to Account</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/">Return to Home</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
      <RegisterForm
        competitionId={competition.id}
        competitionName={competition.name}
        captchaEnabled={settings?.captcha_enabled ?? false}
        captchaSiteKey={settings?.captcha_site_key ?? null}
      />
    </div>
  );
}
