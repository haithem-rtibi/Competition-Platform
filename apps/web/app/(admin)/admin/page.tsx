import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { FormattedDate } from '@/components/common/client-date';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Button,
} from '@competition/ui';
import {
  LayoutDashboard,
  Users,
  Kanban,
  UserCheck,
  UploadCloud,
  Clock,
  ArrowRight,
  Shield,
  Activity,
  Calendar,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { CountdownTimer } from '@/components/public/countdown-timer';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user and verify admin role
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;

  // 2. Fetch competition & settings
  const { data: competition } = await supabase
    .from('competitions')
    .select('name')
    .eq('id', competitionId)
    .single();

  const { data: settings } = await supabase
    .from('competition_settings')
    .select('*')
    .eq('competition_id', competitionId)
    .single();

  // 3. Fetch operational aggregates
  const { data: teams } = await supabase
    .from('teams')
    .select('id, name, status')
    .eq('competition_id', competitionId);

  const teamList = teams || [];
  const totalTeams = teamList.length;
  const maxTeams = settings?.max_teams ?? 20;
  const pendingTeams = teamList.filter((t) => t.status === 'pending').length;
  const confirmedTeams = teamList.filter((t) => t.status === 'confirmed').length;

  const teamIds = teamList.map((t) => t.id);

  let totalMembers = 0;
  if (teamIds.length > 0) {
    const { count } = await supabase
      .from('team_members')
      .select('id', { count: 'exact', head: true })
      .in('team_id', teamIds);
    totalMembers = count ?? 0;
  }

  // Submissions count
  const { count: submissionCount } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('competition_id', competitionId);

  const totalSubmissions = submissionCount ?? 0;
  const pendingSubmissions = Math.max(0, confirmedTeams - totalSubmissions);

  // Recent audit logs
  const { data: recentLogs } = await supabase
    .from('audit_logs')
    .select('id, action, entity, entity_id, created_at')
    .eq('competition_id', competitionId)
    .order('created_at', { ascending: false })
    .limit(6);

  const regStatus = settings?.registration_status || 'closed';
  const isNearTeamCap = totalTeams / maxTeams >= 0.8;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <LayoutDashboard className="h-4 w-4" />
            <span>Operational Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Executive Overview
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Real-time status and telemetry for{' '}
            <span className="font-semibold text-foreground">
              {competition?.name || 'Active Competition'}
            </span>
            .
          </p>
        </div>

        {/* Quick Operational Jump */}
        <div className="flex items-center gap-2">
          <Link href="/admin/teams">
            <Button size="sm" className="gap-1.5 text-xs">
              <Kanban className="h-3.5 w-3.5" />
              <span>Team Board</span>
            </Button>
          </Link>
          <Link href="/admin/registrations">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs">
              <UserCheck className="h-3.5 w-3.5" />
              <span>Approvals ({pendingTeams})</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Teams Metric */}
        <Card className="p-4 bg-card/60 backdrop-blur border space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Registered Teams</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-foreground">
                {totalTeams}
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                / {maxTeams} Max
              </span>
            </div>
            {/* Progress Bar */}
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  totalTeams >= maxTeams
                    ? 'bg-destructive'
                    : isNearTeamCap
                    ? 'bg-amber-500'
                    : 'bg-primary'
                }`}
                style={{ width: `${Math.min(100, (totalTeams / maxTeams) * 100)}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>{confirmedTeams} Confirmed</span>
            {pendingTeams > 0 && (
              <span className="text-amber-600 font-semibold">{pendingTeams} Pending</span>
            )}
          </div>
        </Card>

        {/* Participants Metric */}
        <Card className="p-4 bg-card/60 backdrop-blur border space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Total Participants</span>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-foreground">
              {totalMembers}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Active student & developer roster entries
            </p>
          </div>
          <p className="text-[11px] text-muted-foreground pt-1">
            Avg {(totalTeams > 0 ? (totalMembers / totalTeams).toFixed(1) : 0)} members / team
          </p>
        </Card>

        {/* Registration Status */}
        <Card className="p-4 bg-card/60 backdrop-blur border space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Registration Status</span>
            <Calendar className="h-4 w-4 text-blue-600" />
          </div>
          <div>
            <Badge
              variant={
                regStatus === 'open'
                  ? 'default'
                  : regStatus === 'scheduled'
                  ? 'secondary'
                  : 'outline'
              }
              className="text-xs font-bold uppercase tracking-wider px-2 py-0.5"
            >
              {regStatus}
            </Badge>
            <p className="text-[11px] text-muted-foreground mt-1.5">
              {regStatus === 'open'
                ? 'Public leader registration is live'
                : regStatus === 'scheduled'
                ? 'Automated countdown schedule'
                : 'Registration closed to new leaders'}
            </p>
          </div>
          <Link
            href="/admin/competition/registration"
            className="text-[11px] text-primary hover:underline font-medium flex items-center gap-1 pt-1"
          >
            <span>Change window</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>

        {/* Submissions Metric */}
        <Card className="p-4 bg-card/60 backdrop-blur border space-y-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Project Deliverables</span>
            <UploadCloud className="h-4 w-4 text-purple-600" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-foreground">
                {totalSubmissions}
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                {pendingSubmissions} Pending
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {confirmedTeams > 0
                ? `${Math.round((totalSubmissions / confirmedTeams) * 100)}% submission rate`
                : 'No confirmed teams yet'}
            </p>
          </div>
          <Link
            href="/admin/submissions"
            className="text-[11px] text-primary hover:underline font-medium flex items-center gap-1 pt-1"
          >
            <span>Inspect submissions</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>
      </div>

      {/* Deadlines & Countdowns Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Registration Deadline Card */}
        <Card className="p-4 sm:p-5 border bg-card/60 backdrop-blur space-y-3 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary shrink-0" />
              <h3 className="font-bold text-sm">Registration Deadline</h3>
            </div>
            <Link
              href="/admin/competition/registration"
              className="text-xs text-primary hover:underline font-medium"
            >
              Configure
            </Link>
          </div>
          {settings?.registration_deadline ? (
            <div className="space-y-2.5">
              <p className="text-xs text-muted-foreground">
                Closes on{' '}
                <span className="font-semibold text-foreground" suppressHydrationWarning>
                  <FormattedDate date={settings.registration_deadline} format="datetime" />
                </span>{' '}
                <span className="text-[11px] font-mono">({settings.registration_timezone || 'UTC'})</span>
              </p>
              <div className="pt-1">
                <CountdownTimer
                  deadline={settings.registration_deadline}
                  timezone={settings.registration_timezone}
                  compact
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic py-2">
              No registration deadline scheduled.
            </p>
          )}
        </Card>

        {/* Submission Deadline Card */}
        <Card className="p-4 sm:p-5 border bg-card/60 backdrop-blur space-y-3 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary shrink-0" />
              <h3 className="font-bold text-sm">Project Submission Deadline</h3>
            </div>
            <Link
              href="/admin/competition/deadlines"
              className="text-xs text-primary hover:underline font-medium"
            >
              Configure
            </Link>
          </div>
          {settings?.submission_deadline ? (
            <div className="space-y-2.5">
              <p className="text-xs text-muted-foreground">
                Closes on{' '}
                <span className="font-semibold text-foreground" suppressHydrationWarning>
                  <FormattedDate date={settings.submission_deadline} format="datetime" />
                </span>{' '}
                <span className="text-[11px] font-mono">({settings.submission_timezone || 'UTC'})</span>
              </p>
              <div className="pt-1">
                <CountdownTimer
                  deadline={settings.submission_deadline}
                  timezone={settings.submission_timezone}
                  compact
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic py-2">
              No submission deadline scheduled.
            </p>
          )}
        </Card>
      </div>

      {/* Operational Quick Actions & Recent Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Management Links */}
        <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b">
            <Activity className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm">Quick Operations</h3>
          </div>
          <div className="space-y-2 text-xs">
            <Link
              href="/admin/teams"
              className="flex items-center justify-between p-2.5 rounded-lg border hover:bg-muted/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Kanban className="h-4 w-4 text-primary" />
                <span className="font-medium">Drag-and-Drop Team Board</span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>

            <Link
              href="/admin/members"
              className="flex items-center justify-between p-2.5 rounded-lg border hover:bg-muted/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <span className="font-medium">Participant Directory</span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>

            <Link
              href="/admin/cms/landing"
              className="flex items-center justify-between p-2.5 rounded-lg border hover:bg-muted/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4 text-primary" />
                <span className="font-medium">Landing Page CMS</span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>

            <Link
              href="/admin/cms/branding"
              className="flex items-center justify-between p-2.5 rounded-lg border hover:bg-muted/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span className="font-medium">Branding & Color Theme</span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          </div>
        </Card>

        {/* Recent Audit Log Feed */}
        <Card className="lg:col-span-2 p-5 border bg-card/60 backdrop-blur space-y-4">
          <div className="flex items-center justify-between pb-2 border-b">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <h3 className="font-bold text-sm">Recent Audit Log Events</h3>
            </div>
            <Link
              href="/admin/security/audit-logs"
              className="text-xs text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="space-y-2">
            {!recentLogs || recentLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-6 text-center">
                No administrative actions logged yet.
              </p>
            ) : (
              recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Badge variant="outline" className="font-mono text-[10px] px-1.5 py-0 uppercase">
                      {log.action}
                    </Badge>
                    <span className="text-muted-foreground truncate">
                      {log.entity} ({log.entity_id.slice(0, 8)}...)
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground/80 shrink-0 font-mono" suppressHydrationWarning>
                    <FormattedDate date={log.created_at} format="time" />
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
