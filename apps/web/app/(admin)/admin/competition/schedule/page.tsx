import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import { SettingsScheduleForm } from '@/components/admin/settings-schedule-form';
import { Calendar } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCompetitionSchedulePage() {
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
    .select(
      'registration_status, registration_deadline, submission_deadline, registration_timezone, submission_timezone'
    )
    .eq('competition_id', competitionId)
    .single();

  const initialData = {
    registrationStatus: (settings?.registration_status || 'closed') as
      | 'open'
      | 'closed'
      | 'scheduled',
    registrationDeadline: settings?.registration_deadline || null,
    submissionDeadline: settings?.submission_deadline || null,
    timezone: settings?.registration_timezone || settings?.submission_timezone || 'Africa/Tunis',
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Calendar className="h-4 w-4" />
          <span>Timeline & Milestones</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Schedule & Deadlines
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Centrally configure the team registration window, project deliverable submission cutoffs, and canonical timezone.
        </p>
      </div>

      <SettingsScheduleForm initialData={initialData} />
    </div>
  );
}
