import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  EvaluationWorkspace,
  type EvaluationCriterionItem,
  type ExistingCriterionScore,
} from '@/components/judge/evaluation-workspace';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{
    teamId: string;
  }>;
}

export default async function JudgeEvaluateTeamPage({ params }: PageProps) {
  const { teamId } = await params;
  if (!teamId) notFound();

  const supabase = await getServerSupabase();

  // 1. Authenticate user & check evaluator role
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect('/login');

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .in('role', ['admin', 'judge']);

  if (!roles || roles.length === 0) redirect('/login');
  const competitionId = roles[0].competition_id;
  const currentUserId = authData.user.id;

  // 2. Fetch team and ensure it belongs to this competition
  const { data: team, error: teamErr } = await supabase
    .from('teams')
    .select('id, name, status, competition_id')
    .eq('id', teamId)
    .eq('competition_id', competitionId)
    .maybeSingle();

  if (teamErr || !team) notFound();

  // 3. Fetch competition settings for blind reviewing
  const { data: settings } = await supabase
    .from('competition_settings')
    .select('blind_reviewing')
    .eq('competition_id', competitionId)
    .single();

  const blindReviewing = settings?.blind_reviewing ?? false;

  // 4. Fetch submission deliverables
  const { data: submission, error: subErr } = await supabase
    .from('submissions')
    .select('github_url, documentation_path, custom_fields, submitted_at')
    .eq('team_id', teamId)
    .eq('competition_id', competitionId)
    .maybeSingle();

  if (subErr || !submission) {
    return (
      <div className="p-12 text-center border-2 border-dashed border-border/60 rounded-xl space-y-3">
        <h2 className="text-lg font-bold text-foreground">No Submission Deliverables Found</h2>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          This team has not yet submitted their deliverables (GitHub repository & architecture documentation).
        </p>
      </div>
    );
  }

  // 5. Fetch documentation content from storage if path exists
  let documentationContent = '';
  const documentationFileName = submission.documentation_path
    ? submission.documentation_path.split('/').pop() || 'architecture.md'
    : 'architecture.md';

  if (submission.documentation_path) {
    try {
      const { data: fileBlob } = await supabase.storage
        .from('submissions')
        .download(submission.documentation_path);

      if (fileBlob) {
        documentationContent = await fileBlob.text();
      }
    } catch {
      documentationContent = `# Project Architecture\n\n*Documentation file registered at:* \`${submission.documentation_path}\`\n\nFile preview is currently unavailable directly.`;
    }
  }

  // 6. Fetch scoring criteria for this competition
  const { data: rawCriteria } = await supabase
    .from('score_criteria')
    .select('id, name, description, weight, max_score, display_order')
    .eq('competition_id', competitionId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  const criteria: EvaluationCriterionItem[] = (rawCriteria || []).map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    weight: c.weight,
    maxScore: c.max_score,
    displayOrder: c.display_order,
  }));

  // 7. Fetch existing scores from this judge for this team
  const { data: rawScores } = await supabase
    .from('scores')
    .select('criteria_id, score, notes')
    .eq('team_id', teamId)
    .eq('judge_id', currentUserId);

  const existingScores: ExistingCriterionScore[] = (rawScores || []).map((s) => ({
    criteriaId: s.criteria_id,
    score: s.score,
    notes: s.notes,
  }));

  // 8. Fetch evaluation assignment record for this judge & team
  const { data: assignment } = await supabase
    .from('evaluation_assignments')
    .select('status, expires_at, feedback')
    .eq('team_id', teamId)
    .eq('judge_id', currentUserId)
    .maybeSingle();

  const assignmentStatus = (assignment?.status as 'claimed' | 'completed' | 'released') || 'claimed';
  const expiresAt = assignment?.expires_at || null;
  const existingFeedback = assignment?.feedback || null;

  // 9. Compute display name (blind mode masked or team name)
  const displayName = blindReviewing
    ? `Anonymous Project #${teamId.slice(0, 8).toUpperCase()}`
    : team.name;

  return (
    <EvaluationWorkspace
      teamId={teamId}
      displayName={displayName}
      githubUrl={submission.github_url}
      documentationContent={documentationContent}
      documentationFileName={documentationFileName}
      customFields={(submission.custom_fields as Record<string, unknown>) || {}}
      criteria={criteria}
      existingScores={existingScores}
      existingFeedback={existingFeedback}
      assignmentStatus={assignmentStatus}
      expiresAt={expiresAt}
      blindReviewing={blindReviewing}
    />
  );
}
