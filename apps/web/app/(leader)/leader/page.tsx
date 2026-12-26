import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSupabase } from '@/lib/supabase-server';
import { CountdownTimer } from '@/components/public/countdown-timer';
import { FormattedDate } from '@/components/common/client-date';
import { AnnouncementsList, type AnnouncementItem } from '@/components/public/announcements-list';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '@competition/ui';
import {
  Users,
  UploadCloud,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ArrowRight,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LeaderDashboardPage() {
  const supabase = await getServerSupabase();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    redirect('/login');
  }

  // 1. Fetch team
  const { data: team } = await supabase
    .from('teams')
    .select('id, name, status, competition_id, created_at')
    .eq('leader_id', authData.user.id)
    .single();

  if (!team) {
    redirect('/register');
  }

  // 2. Fetch competition settings, team members count, submission, and announcements
  const [settingsRes, membersRes, submissionRes, announcementsRes] = await Promise.all([
    supabase
      .from('competition_settings')
      .select('submission_deadline, submission_timezone, max_members_per_team, registration_status')
      .eq('competition_id', team.competition_id)
      .single(),
    supabase
      .from('team_members')
      .select('id', { count: 'exact', head: true })
      .eq('team_id', team.id),
    supabase
      .from('submissions')
      .select('id, submitted_at, github_url')
      .eq('team_id', team.id)
      .maybeSingle(),
    supabase
      .from('announcements')
      .select('id, title, content, priority, publish_date')
      .eq('competition_id', team.competition_id)
      .eq('published', true)
      .order('publish_date', { ascending: false })
      .limit(3),
  ]);

  const settings = settingsRes.data;
  const memberCount = membersRes.count ?? 1;
  const maxMembers = settings?.max_members_per_team ?? 5;
  const submission = submissionRes.data;
  const timezone = settings?.submission_timezone || 'Africa/Tunis';
  const submissionDeadline = settings?.submission_deadline || null;

  const announcements: AnnouncementItem[] = (announcementsRes.data || []).map((a) => ({
    id: a.id,
    title: a.title,
    content: a.content,
    priority: (a.priority as 'normal' | 'urgent') || 'normal',
    publish_date: a.publish_date,
  }));

  // Status-specific banner configuration
  const renderStatusBanner = () => {
    switch (team.status) {
      case 'confirmed':
        return (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-primary/30 bg-primary/5 text-foreground">
            <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-foreground">Team Confirmed</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your team registration has been officially verified by the tournament organizers. You can now finalize your team roster and prepare your project deliverables.
              </p>
            </div>
          </div>
        );
      case 'pending':
        return (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 text-foreground">
            <Clock className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-foreground">Pending Administrative Confirmation</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your team registration is pending approval by the competition committee. You may continue configuring your team roster and drafting your submission while under review.
              </p>
            </div>
          </div>
        );
      case 'rejected':
        return (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-foreground">
            <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-destructive">Registration Rejected</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your team registration could not be confirmed. Please check your email or contact the organizing committee for details regarding eligibility.
              </p>
            </div>
          </div>
        );
      default:
        return (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-muted bg-muted/20 text-foreground">
            <ShieldAlert className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-foreground">Team Status: {team.status}</h4>
              <p className="text-xs text-muted-foreground">Your team account has been flagged for review.</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* 1. Header with Team Name */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{team.name}</h1>
            <Badge
              variant={
                team.status === 'confirmed'
                  ? 'default'
                  : team.status === 'pending'
                  ? 'secondary'
                  : 'destructive'
              }
              className="text-xs capitalize font-semibold"
            >
              {team.status}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground" suppressHydrationWarning>
            Created on <FormattedDate date={team.created_at} format="date" /> • Team Leader Portal
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/leader/team">Manage Roster</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/leader/submission">Submit Deliverables</Link>
          </Button>
        </div>
      </div>

      {/* 2. Team Status Banner */}
      {renderStatusBanner()}

      {/* 3. Live Submission Deadline Countdown */}
      {submissionDeadline && (
        <CountdownTimer
          deadline={submissionDeadline}
          timezone={timezone}
          label="Project Submission Closes In"
        />
      )}

      {/* 4. Quick Stats & Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Roster Card */}
        <Card className="border shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg font-bold">Team Roster</CardTitle>
              </div>
              <Badge variant="outline" className="font-mono text-xs">
                {memberCount} / {maxMembers}
              </Badge>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Manage your teammates and role specializations. Teammates are included on public rosters and certificates.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <Button variant="outline" asChild className="w-full justify-between text-xs">
              <Link href="/leader/team">
                <span>View and Manage Members</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Deliverables Card */}
        <Card className="border shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UploadCloud className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg font-bold">Project Deliverables</CardTitle>
              </div>
              {submission ? (
                <Badge variant="default" className="text-xs gap-1 font-semibold">
                  <CheckCircle2 className="h-3 w-3" />
                  Submitted
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs font-semibold">
                  Not Submitted
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs text-muted-foreground" suppressHydrationWarning>
              {submission ? (
                <>
                  Last updated on <FormattedDate date={submission.submitted_at} format="date" />. You may revise your files until the deadline.
                </>
              ) : (
                'Upload your public GitHub repository and project documentation before the submission deadline.'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <Button asChild className="w-full justify-between text-xs font-semibold">
              <Link href="/leader/submission">
                <span>{submission ? 'Update Deliverables' : 'Start Submission'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 5. Broadcast Announcements */}
      <div className="space-y-4 pt-4 border-t">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold tracking-tight">Participant Announcements</h3>
            <p className="text-xs text-muted-foreground">Official notifications and schedule updates</p>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs">
            <Link href="/leader/rules">View Rules</Link>
          </Button>
        </div>

        <AnnouncementsList announcements={announcements} timezone={timezone} />
      </div>
    </div>
  );
}
