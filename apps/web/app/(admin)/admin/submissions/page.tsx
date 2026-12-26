import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  SubmissionsViewer,
  type SubmissionRow,
} from '@/components/admin/submissions-viewer';
import { UploadCloud } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminSubmissionsPage() {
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

  // Fetch teams map
  const { data: teams } = await supabase
    .from('teams')
    .select('id, name')
    .eq('competition_id', competitionId);

  const teamMap: Record<string, string> = {};
  (teams || []).forEach((t) => {
    teamMap[t.id] = t.name;
  });

  // Fetch submissions
  const { data: rawSubmissions } = await supabase
    .from('submissions')
    .select('id, team_id, github_url, documentation_path, custom_fields, submitted_at')
    .eq('competition_id', competitionId)
    .order('submitted_at', { ascending: false });

  const submissions: SubmissionRow[] = (rawSubmissions || []).map((s) => ({
    id: s.id,
    teamId: s.team_id,
    teamName: teamMap[s.team_id] || 'Unknown Team',
    githubUrl: s.github_url,
    documentationPath: s.documentation_path,
    customFields: (s.custom_fields as Record<string, unknown>) || {},
    submittedAt: s.submitted_at,
  }));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <UploadCloud className="h-4 w-4" />
          <span>Deliverables Hub</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Project Submissions
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Inspect repositories, uploaded Markdown documentation files, and custom deliverables for all teams.
        </p>
      </div>

      <SubmissionsViewer submissions={submissions} />
    </div>
  );
}
