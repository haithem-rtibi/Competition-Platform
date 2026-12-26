import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '../../lib/supabase-server';
import { CountdownTimer } from '../../components/public/countdown-timer';
import { Button, Badge, Card } from '@competition/ui';
import { FormattedDate } from '../../components/common/client-date';
import {
  DEFAULT_MAX_TEAMS,
  DEFAULT_MAX_MEMBERS_PER_TEAM,
  DEFAULT_TIMEZONE,
  type CmsLandingContent,
  type CompetitionOrganizer,
} from '@competition/core';
import {
  Users,
  Trophy,
  ShieldCheck,
  Calendar,
  ArrowRight,
  BookOpen,
  Bell,
  Sparkles,
  ChevronRight,
  Info,
} from 'lucide-react';
import { OrganizerCard } from '../../components/public/organizer-card';
import { PrizesShowcase } from '../../components/public/prizes-showcase';
import { TimelineRoadmap } from '../../components/public/timeline-roadmap';
import { FaqAccordion } from '../../components/public/faq-accordion';

export const dynamic = 'force-dynamic';

export default async function PublicHomePage() {
  const supabase = await getServerSupabase();

  // 1. Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id, name, slug, description, status')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  let settings = null;
  let cmsContent: CmsLandingContent = {};
  let organizers: CompetitionOrganizer[] = [];
  let confirmedTeamsCount = 0;
  let previewRules: Array<{ id: string; title: string; content: string; display_order: number }> = [];
  let previewAnnouncements: Array<{ id: string; title: string; content: string; priority: string; publish_date: string }> = [];

  if (competition) {
    const [
      settingsRes,
      cmsRes,
      organizersRes,
      teamsCountRes,
      rulesRes,
      announcementsRes,
    ] = await Promise.all([
      supabase.from('competition_settings').select('*').eq('competition_id', competition.id).single(),
      supabase.from('cms_pages').select('content').eq('competition_id', competition.id).eq('page_key', 'landing').maybeSingle(),
      supabase.from('competition_organizers').select('*').eq('competition_id', competition.id).eq('published', true).order('display_order', { ascending: true }),
      supabase.from('teams').select('id', { count: 'exact', head: true }).eq('competition_id', competition.id).eq('status', 'confirmed'),
      supabase.from('rules').select('id, title, content, display_order').eq('competition_id', competition.id).eq('published', true).order('display_order', { ascending: true }).limit(3),
      supabase.from('announcements').select('id, title, content, priority, publish_date').eq('competition_id', competition.id).eq('published', true).order('publish_date', { ascending: false }).limit(3),
    ]);

    if (settingsRes.data) settings = settingsRes.data;
    if (cmsRes.data?.content) cmsContent = cmsRes.data.content as CmsLandingContent;
    if (organizersRes.data) {
      organizers = organizersRes.data.map((o) => ({
        id: o.id,
        competitionId: o.competition_id,
        firstName: o.first_name,
        lastName: o.last_name,
        roleTitle: o.role_title,
        email: o.email,
        photoUrl: o.photo_url,
        bioMarkdown: o.bio_markdown,
        displayOrder: o.display_order,
        published: o.published,
        createdAt: o.created_at,
      }));
    }
    if (typeof teamsCountRes.count === 'number') confirmedTeamsCount = teamsCountRes.count;
    if (rulesRes.data) previewRules = rulesRes.data;
    if (announcementsRes.data) previewAnnouncements = announcementsRes.data;
  }

  // Derive dynamic CMS text with graceful fallbacks
  const regDeadline = settings?.registration_deadline || null;
  const regStatus = settings?.registration_status || 'open';
  const isRegOpen = regStatus === 'open';

  const heroBadgeText = cmsContent.heroBadge || (isRegOpen ? 'Registration is Live' : 'Registration Closed');
  const compName = cmsContent.heroTitle || competition?.name || 'Grand Innovation Challenge';
  const compDesc =
    cmsContent.heroSubtitle ||
    competition?.description ||
    'Build transformative solutions, collaborate with world-class peers, and compete for top honors on our transparent, secure platform.';
  const ctaButtonText = cmsContent.ctaPrimaryText || 'Register Your Team';
  const ctaSecondaryText = cmsContent.ctaSecondaryText || 'Read Competition Rules';

  const aboutBadgeText = cmsContent.aboutBadge || 'Overview & Mission';
  const aboutTitle = cmsContent.aboutSectionTitle || 'About the Competition';
  const aboutBody =
    cmsContent.aboutSectionBody ||
    'Our annual engineering competition brings together the brightest student teams, innovators, and software developers to architect real-world solutions under tight deadlines.';

  const committeeBadgeText = cmsContent.committeeBadge || 'The People Behind the Platform';
  const committeeTitleText = cmsContent.committeeTitle || 'Organizing Committee & Jury';
  const committeeSubtitleText =
    cmsContent.committeeSubtitle ||
    'Meet the faculty coordinators, industry jury, and technical mentors guiding this edition. Click any card to read their curriculum vitae.';

  const announcementsBadgeText = cmsContent.announcementsBadge || 'Latest Updates';
  const announcementsTitleText = cmsContent.announcementsTitle || 'Recent Announcements';

  const rulesBadgeText = cmsContent.rulesBadge || 'Guidelines';
  const rulesTitleText = cmsContent.rulesTitle || 'Competition Guidelines';

  const ctaSectionTitleText = cmsContent.ctaSectionTitle || 'Ready to Participate?';
  const ctaSectionBodyText =
    cmsContent.ctaSectionBody ||
    'Assemble your team, review the competition rules, and secure your registration before capacity is filled.';

  const maxTeams = settings?.max_teams ?? DEFAULT_MAX_TEAMS;
  const maxMembers = settings?.max_members_per_team ?? DEFAULT_MAX_MEMBERS_PER_TEAM;
  const timezone = settings?.registration_timezone || DEFAULT_TIMEZONE;

  // Section visibility flags from CMS
  const showPrizes = cmsContent.showPrizes !== false && cmsContent.prizes && cmsContent.prizes.length > 0;
  const showTimeline = cmsContent.showTimeline !== false && cmsContent.timeline && cmsContent.timeline.length > 0;
  const showFaq = cmsContent.showFaq !== false && cmsContent.faqs && cmsContent.faqs.length > 0;
  const showOrganizers = cmsContent.showOrganizers !== false && organizers.length > 0;

  return (
    <div className="flex flex-col items-center w-full">
      {/* 1. Hero Section with Modern Ambient Glow */}
      <section className="relative w-full py-16 sm:py-24 lg:py-32 border-b overflow-hidden bg-gradient-to-b from-background via-muted/20 to-background">
        {/* Subtle decorative glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-primary/10 blur-[120px] rounded-full pointer-events-none -z-10" />

        <div className="container mx-auto max-w-5xl px-4 sm:px-6 text-center space-y-6 relative">
          <div className="flex justify-center">
            <Badge
              variant={isRegOpen ? 'default' : 'secondary'}
              className="px-3.5 py-1 text-xs font-semibold uppercase tracking-wider gap-1.5 shadow-2xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{heroBadgeText}</span>
            </Badge>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground max-w-4xl mx-auto leading-tight">
            {compName}
          </h1>

          <p className="text-base sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {compDesc}
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            {isRegOpen ? (
              <Button size="lg" asChild className="w-full sm:w-auto font-semibold gap-2 shadow-md">
                <Link href="/register">
                  <span>{ctaButtonText}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button size="lg" variant="outline" asChild className="w-full sm:w-auto font-semibold">
                <Link href="/teams">View Participating Teams</Link>
              </Button>
            )}
            <Button size="lg" variant="outline" asChild className="w-full sm:w-auto font-semibold">
              <Link href="/rules">{ctaSecondaryText}</Link>
            </Button>
          </div>

          {/* 2. Real-time Countdown Timer */}
          {regDeadline && (
            <div className="pt-8 max-w-2xl mx-auto">
              <CountdownTimer
                deadline={regDeadline}
                timezone={timezone}
                registrationStatus={regStatus}
                label="Team Registration Closes In"
              />
            </div>
          )}
        </div>
      </section>

      {/* 2. Key Parameters & Live Stats Grid */}
      <section className="w-full py-12 border-b bg-muted/10">
        <div className="container mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <Card className="border bg-card/60 backdrop-blur p-6 space-y-2 hover:border-primary/40 transition-colors">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Trophy className="h-5 w-5" />
              </div>
              <p className="text-3xl font-extrabold text-foreground">
                {confirmedTeamsCount} <span className="text-sm font-semibold text-muted-foreground">/ {maxTeams}</span>
              </p>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Confirmed Teams / Capacity
              </p>
            </Card>

            <Card className="border bg-card/60 backdrop-blur p-6 space-y-2 hover:border-primary/40 transition-colors">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-3xl font-extrabold text-foreground">{maxMembers}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Max Members per Team
              </p>
            </Card>

            <Card className="border bg-card/60 backdrop-blur p-6 space-y-2 hover:border-primary/40 transition-colors">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Calendar className="h-5 w-5" />
              </div>
              <p className="text-sm font-bold text-foreground truncate mt-2">{timezone}</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mt-3">
                Official Timezone
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* 3. About Section (Direct from Dynamic CMS) */}
      <section className="w-full py-16 sm:py-20 border-b bg-background">
        <div className="container mx-auto max-w-4xl px-4 sm:px-6 text-center space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
            <Info className="h-3.5 w-3.5" />
            <span>{aboutBadgeText}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {aboutTitle}
          </h2>

          <div className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto space-y-4">
            <p className="whitespace-pre-line">{aboutBody}</p>
          </div>
        </div>
      </section>

      {/* 4. Prizes & Awards Showcase (From Dynamic CMS) */}
      {showPrizes && (
        <PrizesShowcase
          prizes={cmsContent.prizes}
          badge={cmsContent.prizesBadge}
          title={cmsContent.prizesTitle}
          subtitle={cmsContent.prizesSubtitle}
        />
      )}

      {/* 5. Event Timeline & Stages (From Dynamic CMS) */}
      {showTimeline && (
        <TimelineRoadmap
          timeline={cmsContent.timeline}
          badge={cmsContent.timelineBadge}
          title={cmsContent.timelineTitle}
          subtitle={cmsContent.timelineSubtitle}
        />
      )}

      {/* 6. Organizing Committee & Mentors Section */}
      {showOrganizers && (
        <section className="w-full py-16 sm:py-20 border-b bg-gradient-to-b from-background via-muted/10 to-background">
          <div className="container mx-auto max-w-5xl px-4 sm:px-6 space-y-10">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                <Users className="h-3.5 w-3.5" />
                <span>{committeeBadgeText}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                {committeeTitleText}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
                {committeeSubtitleText}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {organizers.map((org) => (
                <OrganizerCard key={org.id} organizer={org} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Announcements Preview */}
      {previewAnnouncements.length > 0 && (
        <section className="w-full py-16 border-b">
          <div className="container mx-auto max-w-5xl px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  <Bell className="h-4 w-4" />
                  <span>{announcementsBadgeText}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{announcementsTitleText}</h2>
              </div>
              <Button variant="ghost" asChild className="gap-1 text-sm font-semibold">
                <Link href="/announcements">
                  <span>View All</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {previewAnnouncements.map((ann) => (
                <Card key={ann.id} className="border flex flex-col justify-between p-5 space-y-3">
                  <div className="space-y-2">
                    {ann.priority === 'urgent' && (
                      <Badge variant="destructive" className="text-[10px] px-2 py-0.5 uppercase font-bold">
                        Urgent
                      </Badge>
                    )}
                    <h3 className="font-bold text-base line-clamp-2">{ann.title}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                      {ann.content}
                    </p>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono pt-2 border-t" suppressHydrationWarning>
                    <FormattedDate date={ann.publish_date} format="date" />
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Rules Guidelines Preview */}
      {previewRules.length > 0 && (
        <section className="w-full py-16 border-b bg-muted/5">
          <div className="container mx-auto max-w-5xl px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  <BookOpen className="h-4 w-4" />
                  <span>{rulesBadgeText}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{rulesTitleText}</h2>
              </div>
              <Button variant="ghost" asChild className="gap-1 text-sm font-semibold">
                <Link href="/rules">
                  <span>View Full Rules</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {previewRules.map((rule, idx) => (
                <Card key={rule.id} className="border p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      0{idx + 1}
                    </Badge>
                    <h3 className="font-bold text-base truncate">{rule.title}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-4 leading-relaxed">
                    {rule.content}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Frequently Asked Questions (FAQ) */}
      {showFaq && (
        <FaqAccordion
          faqs={cmsContent.faqs}
          badge={cmsContent.faqBadge}
          title={cmsContent.faqTitle}
          subtitle={cmsContent.faqSubtitle}
        />
      )}

      {/* 10. Footer Call-to-Action */}
      <section className="w-full py-16 sm:py-20 bg-muted/20">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6 text-center space-y-4">
          <ShieldCheck className="mx-auto h-10 w-10 text-primary" />
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{ctaSectionTitleText}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-lg mx-auto">
            {ctaSectionBodyText}
          </p>
          <div className="pt-2 flex justify-center">
            {isRegOpen ? (
              <Button size="lg" asChild className="font-semibold shadow-md">
                <Link href="/register">{ctaButtonText}</Link>
              </Button>
            ) : (
              <Button size="lg" variant="outline" asChild>
                <Link href="/teams">Explore Teams</Link>
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
