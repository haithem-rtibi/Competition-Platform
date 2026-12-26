import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  SubmissionForm,
  type CustomFieldDefinition,
  type ExistingSubmission,
} from '@/components/leader/submission-form';
import { UploadCloud, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@competition/ui';
import { FormattedDate } from '@/components/common/client-date';

export const dynamic = 'force-dynamic';

export default async function LeaderSubmissionPage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    redirect('/login');
  }

  // 2. Fetch leader's team
  const { data: team } = await supabase
    .from('teams')
    .select('id, name, competition_id, status')
    .eq('leader_id', authData.user.id)
    .single();

  if (!team) {
    redirect('/register');
  }

  // 3. Fetch competition settings for deadline & security
  const { data: settings } = await supabase
    .from('competition_settings')
    .select('submission_deadline, submission_timezone, captcha_enabled, captcha_site_key')
    .eq('competition_id', team.competition_id)
    .single();

  const deadline = settings?.submission_deadline
    ? new Date(settings.submission_deadline)
    : null;
  const isDeadlinePassed = deadline ? new Date() > deadline : false;

  // 4. Fetch custom submission fields defined for this competition
  const { data: rawFields } = await supabase
    .from('submission_fields')
    .select('name, label, field_type, required, display_order')
    .eq('competition_id', team.competition_id)
    .order('display_order', { ascending: true });

  const customFieldDefs: CustomFieldDefinition[] = (
    (rawFields as Array<{
      name: string;
      label: string;
      field_type: string;
      required: boolean;
      display_order: number;
    }> | null) || []
  ).map((f) => ({
    name: f.name,
    label: f.label,
    field_type: f.field_type as CustomFieldDefinition['field_type'],
    required: f.required,
    display_order: f.display_order,
  }));

  // 5. Fetch existing submission if present
  const { data: submission } = await supabase
    .from('submissions')
    .select('id, github_url, documentation_path, custom_fields, submitted_at')
    .eq('team_id', team.id)
    .maybeSingle();

  const existingSubmission: ExistingSubmission | null = submission
    ? {
        githubUrl: submission.github_url,
        documentationPath: submission.documentation_path,
        customFields:
          (submission.custom_fields as Record<string, unknown>) || {},
        submittedAt: submission.submitted_at,
      }
    : null;

  const formattedDeadline = deadline
    ? deadline.toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: settings?.submission_timezone || 'UTC',
      }) + ` (${settings?.submission_timezone || 'UTC'})`
    : 'No deadline set';

  return (
    <div className="container mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <UploadCloud className="h-4 w-4" />
            <span>Deliverables</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Project Submission
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Submit your team's code repository and Markdown documentation for{' '}
            <span className="font-semibold text-foreground">{team.name}</span>.
          </p>
        </div>

        {/* Deadline Status Badge */}
        <div className="flex flex-col sm:items-end gap-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>Deadline:</span>
          </div>
          <Badge
            variant={isDeadlinePassed ? 'destructive' : 'secondary'}
            className="font-mono text-xs px-2.5 py-1"
          >
            {formattedDeadline}
          </Badge>
        </div>
      </div>

      {/* Deadline Notice */}
      {isDeadlinePassed ? (
        <div className="flex items-start gap-3 p-4 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Submission Deadline Passed</p>
            <p className="text-xs text-destructive/90 leading-relaxed">
              The deadline for submitting deliverables has ended. You can view your previously uploaded deliverables below, but new submissions and edits are locked.
            </p>
          </div>
        </div>
      ) : existingSubmission ? (
        <div className="flex items-start gap-3 p-4 rounded-lg border border-primary/30 bg-primary/5 text-primary text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Active Submission on File</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your team has an active project submission recorded on{' '}
              <span className="font-medium text-foreground" suppressHydrationWarning>
                <FormattedDate date={existingSubmission.submittedAt} format="datetime" />
              </span>
              . You may re-submit with updates at any time before the deadline.
            </p>
          </div>
        </div>
      ) : null}

      {/* Main Form */}
      <SubmissionForm
        teamId={team.id}
        customFieldDefs={customFieldDefs}
        existingSubmission={existingSubmission}
        isDeadlinePassed={isDeadlinePassed}
        captchaEnabled={settings?.captcha_enabled ?? false}
        captchaSiteKey={settings?.captcha_site_key ?? null}
      />
    </div>
  );
}
