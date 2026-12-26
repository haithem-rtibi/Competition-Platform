'use client';

import React, { useState, useTransition } from 'react';
import { updateCmsPageAction } from '../../lib/actions/admin';
import type { CmsLandingContent, CmsPrizeItem, CmsTimelineItem, CmsFaqItem } from '@competition/core';
import {
  Input,
  Textarea,
  Button,
  Card,
  Alert,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@competition/ui';
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Trophy,
  Calendar,
  HelpCircle,
  Users,
  Plus,
  Trash2,
  ExternalLink,
  Bell,
  ShieldCheck,
  Sparkles,
  Info,
} from 'lucide-react';
import Link from 'next/link';

interface CmsLandingFormProps {
  initialContent: CmsLandingContent;
}

export function CmsLandingForm({ initialContent }: CmsLandingFormProps) {
  // Ensure default structures exist
  const defaultPrizes: CmsPrizeItem[] = [
    { rank: 1, title: 'Grand Champion 🥇', reward: '5,000 TND + Cloud Credits', description: 'Top honors awarded to the highest scoring overall solution.' },
    { rank: 2, title: 'First Runner Up 🥈', reward: '3,000 TND + Hardware Kits', description: 'Exceptional architectural execution and innovation.' },
    { rank: 3, title: 'Second Runner Up 🥉', reward: '1,500 TND + Tech Mentorship', description: 'Outstanding technical potential and team collaboration.' },
  ];

  const defaultTimeline: CmsTimelineItem[] = [
    { phase: 'Phase 1', title: 'Team Registration Opens', date: 'October 15, 2026', description: 'Captains register team rosters and select challenge tracks.' },
    { phase: 'Phase 2', title: 'Registration Deadline & Check-In', date: 'October 25, 2026', description: 'Final roster locks and participant verification.' },
    { phase: 'Phase 3', title: 'Hacking & Project Submission', date: 'November 05, 2026', description: '48-hour build sprint and code delivery.' },
    { phase: 'Phase 4', title: 'Grand Finale & Award Ceremony', date: 'November 08, 2026', description: 'Live project pitches, jury evaluations, and podium crowning.' },
  ];

  const defaultFaqs: CmsFaqItem[] = [
    { question: 'Who is eligible to participate in the competition?', answer: 'Undergraduate and graduate university students, tech club members, and recent alumni are eligible to form teams.' },
    { question: 'What is the required team size?', answer: 'Teams must strictly consist of between 2 and 5 members with 1 permanent team leader.' },
    { question: 'Is participation free of charge?', answer: 'Yes, participation is 100% free of charge with all platform tools and mentorship provided.' },
    { question: 'How are projects evaluated?', answer: 'Submissions are assessed blindly by industry judges based on technical complexity, architecture, UI/UX, and real-world viability.' },
  ];

  const [content, setContent] = useState<CmsLandingContent>({
    heroBadge: initialContent.heroBadge || '',
    heroTitle: initialContent.heroTitle || 'Build the Future with Intelligence',
    heroSubtitle: initialContent.heroSubtitle || 'The premier university engineering competition. Build groundbreaking solutions, collaborate with peers, and compete for top honors.',
    ctaPrimaryText: initialContent.ctaPrimaryText || 'Register Your Team',
    ctaSecondaryText: initialContent.ctaSecondaryText || 'Read Competition Rules',
    aboutBadge: initialContent.aboutBadge || 'Overview & Mission',
    aboutSectionTitle: initialContent.aboutSectionTitle || 'About the Competition',
    aboutSectionBody: initialContent.aboutSectionBody || 'Our annual innovation challenge brings together elite builders, designers, and software engineers to architect real-world solutions under tight deadlines.',
    prizesBadge: initialContent.prizesBadge || 'Prizes & Recognition',
    prizesTitle: initialContent.prizesTitle || 'Rewards for Excellence',
    prizesSubtitle: initialContent.prizesSubtitle || 'Top performing engineering teams receive prestigious honors, hardware kits, and financial sponsorship.',
    timelineBadge: initialContent.timelineBadge || 'Event Roadmap',
    timelineTitle: initialContent.timelineTitle || 'Competition Stages & Deadlines',
    timelineSubtitle: initialContent.timelineSubtitle || 'Stay on track with key dates from initial registration to live demo day and scoring.',
    committeeBadge: initialContent.committeeBadge || 'The People Behind the Platform',
    committeeTitle: initialContent.committeeTitle || 'Organizing Committee & Jury',
    committeeSubtitle: initialContent.committeeSubtitle || 'Meet the faculty coordinators, industry jury, and technical mentors guiding this edition. Click any card to read their curriculum vitae.',
    announcementsBadge: initialContent.announcementsBadge || 'Latest Updates',
    announcementsTitle: initialContent.announcementsTitle || 'Recent Announcements',
    rulesBadge: initialContent.rulesBadge || 'Guidelines',
    rulesTitle: initialContent.rulesTitle || 'Competition Guidelines',
    faqBadge: initialContent.faqBadge || 'Got Questions?',
    faqTitle: initialContent.faqTitle || 'Frequently Asked Questions',
    faqSubtitle: initialContent.faqSubtitle || 'Everything you need to know about team eligibility, submission guidelines, and event logistics.',
    ctaSectionTitle: initialContent.ctaSectionTitle || 'Ready to Participate?',
    ctaSectionBody: initialContent.ctaSectionBody || 'Assemble your team, review the competition rules, and secure your registration before capacity is filled.',
    footerDescription: initialContent.footerDescription || 'High-performance, secure, and transparent competition platform engineered for modern academic, technological, and innovation challenges.',
    footerText: initialContent.footerText || '© 2026 Open Tech University. All rights reserved.',
    showPrizes: initialContent.showPrizes ?? true,
    prizes: initialContent.prizes && initialContent.prizes.length > 0 ? initialContent.prizes : defaultPrizes,
    showTimeline: initialContent.showTimeline ?? true,
    timeline: initialContent.timeline && initialContent.timeline.length > 0 ? initialContent.timeline : defaultTimeline,
    showFaq: initialContent.showFaq ?? true,
    faqs: initialContent.faqs && initialContent.faqs.length > 0 ? initialContent.faqs : defaultFaqs,
    showOrganizers: initialContent.showOrganizers ?? true,
    ...initialContent,
  });

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleFieldChange = (key: keyof CmsLandingContent, value: unknown) => {
    setContent((prev) => ({ ...prev, [key]: value }));
  };

  // Prizes Handlers
  const handleAddPrize = () => {
    const nextRank = (content.prizes?.length || 0) + 1;
    const newPrize: CmsPrizeItem = {
      rank: nextRank,
      title: `Special Award ${nextRank}`,
      reward: '500 TND + Swag Bag',
      description: 'Recognizing innovative achievements.',
    };
    setContent((prev) => ({ ...prev, prizes: [...(prev.prizes || []), newPrize] }));
  };

  const handleUpdatePrize = (index: number, field: keyof CmsPrizeItem, value: string | number) => {
    setContent((prev) => {
      const updated = [...(prev.prizes || [])];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, prizes: updated };
    });
  };

  const handleRemovePrize = (index: number) => {
    setContent((prev) => {
      const updated = (prev.prizes || []).filter((_, i) => i !== index);
      return { ...prev, prizes: updated };
    });
  };

  // Timeline Handlers
  const handleAddTimeline = () => {
    const nextPhase = `Phase ${(content.timeline?.length || 0) + 1}`;
    const newPhase: CmsTimelineItem = {
      phase: nextPhase,
      title: 'Milestone Title',
      date: 'Date / Time',
      description: 'Milestone details and deadlines.',
    };
    setContent((prev) => ({ ...prev, timeline: [...(prev.timeline || []), newPhase] }));
  };

  const handleUpdateTimeline = (index: number, field: keyof CmsTimelineItem, value: string) => {
    setContent((prev) => {
      const updated = [...(prev.timeline || [])];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, timeline: updated };
    });
  };

  const handleRemoveTimeline = (index: number) => {
    setContent((prev) => {
      const updated = (prev.timeline || []).filter((_, i) => i !== index);
      return { ...prev, timeline: updated };
    });
  };

  // FAQ Handlers
  const handleAddFaq = () => {
    const newFaq: CmsFaqItem = {
      question: 'New Frequently Asked Question',
      answer: 'Clear, concise answer for competition participants.',
    };
    setContent((prev) => ({ ...prev, faqs: [...(prev.faqs || []), newFaq] }));
  };

  const handleUpdateFaq = (index: number, field: keyof CmsFaqItem, value: string) => {
    setContent((prev) => {
      const updated = [...(prev.faqs || [])];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, faqs: updated };
    });
  };

  const handleRemoveFaq = (index: number) => {
    setContent((prev) => {
      const updated = (prev.faqs || []).filter((_, i) => i !== index);
      return { ...prev, faqs: updated };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateCmsPageAction('landing', content as Record<string, unknown>);
      if (res.success) {
        setNotification({
          type: 'success',
          message: 'Landing page CMS content updated successfully.',
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update CMS page.',
        });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {notification && (
        <Alert
          variant={notification.type === 'error' ? 'destructive' : 'default'}
          className={`flex items-start justify-between py-3 text-xs ${
            notification.type === 'success'
              ? 'border-primary/40 bg-primary/10 text-primary'
              : ''
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-muted-foreground hover:text-foreground text-xs underline"
          >
            Dismiss
          </button>
        </Alert>
      )}

      {/* Tabs navigation for clean organization */}
      <Tabs defaultValue="hero" className="w-full">
        <TabsList className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 w-full h-auto p-1 bg-muted/60 gap-1">
          <TabsTrigger value="hero" className="gap-1.5 py-2 text-xs font-semibold">
            <FileText className="h-3.5 w-3.5" />
            <span>Hero & About</span>
          </TabsTrigger>
          <TabsTrigger value="announcements" className="gap-1.5 py-2 text-xs font-semibold">
            <Bell className="h-3.5 w-3.5" />
            <span>Updates & Rules</span>
          </TabsTrigger>
          <TabsTrigger value="prizes" className="gap-1.5 py-2 text-xs font-semibold">
            <Trophy className="h-3.5 w-3.5" />
            <span>Prizes</span>
          </TabsTrigger>
          <TabsTrigger value="timeline" className="gap-1.5 py-2 text-xs font-semibold">
            <Calendar className="h-3.5 w-3.5" />
            <span>Timeline</span>
          </TabsTrigger>
          <TabsTrigger value="faqs" className="gap-1.5 py-2 text-xs font-semibold">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>FAQs</span>
          </TabsTrigger>
          <TabsTrigger value="committee" className="gap-1.5 py-2 text-xs font-semibold">
            <Users className="h-3.5 w-3.5" />
            <span>Organizers</span>
          </TabsTrigger>
          <TabsTrigger value="footer" className="gap-1.5 py-2 text-xs font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>CTA & Footer</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Hero & About */}
        <TabsContent value="hero" className="space-y-5 pt-4">
          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Hero Banner Section</span>
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Hero Status Badge (optional custom text)</label>
                <Input
                  value={String(content.heroBadge || '')}
                  onChange={(e) => handleFieldChange('heroBadge', e.target.value)}
                  placeholder="e.g. Registration is Live / التسجيل مفتوح الآن"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Hero Heading (Main Title)</label>
                <Input
                  value={String(content.heroTitle || '')}
                  onChange={(e) => handleFieldChange('heroTitle', e.target.value)}
                  placeholder="e.g. Build the Future with Intelligence"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Hero Subtitle</label>
                <Textarea
                  value={String(content.heroSubtitle || '')}
                  onChange={(e) => handleFieldChange('heroSubtitle', e.target.value)}
                  placeholder="e.g. An intensive engineering challenge..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Primary CTA Button Label</label>
                  <Input
                    value={String(content.ctaPrimaryText || '')}
                    onChange={(e) => handleFieldChange('ctaPrimaryText', e.target.value)}
                    placeholder="e.g. Register Your Team"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Secondary CTA Button Label</label>
                  <Input
                    value={String(content.ctaSecondaryText || '')}
                    onChange={(e) => handleFieldChange('ctaSecondaryText', e.target.value)}
                    placeholder="e.g. Read Competition Rules"
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              <span>About & Mission Section</span>
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Badge Pill Text</label>
                <Input
                  value={String(content.aboutBadge || '')}
                  onChange={(e) => handleFieldChange('aboutBadge', e.target.value)}
                  placeholder="e.g. Overview & Mission"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Heading</label>
                <Input
                  value={String(content.aboutSectionTitle || '')}
                  onChange={(e) => handleFieldChange('aboutSectionTitle', e.target.value)}
                  placeholder="e.g. About the Competition"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Body</label>
                <Textarea
                  value={String(content.aboutSectionBody || '')}
                  onChange={(e) => handleFieldChange('aboutSectionBody', e.target.value)}
                  placeholder="Detailed description of the competition rules and structure..."
                  rows={4}
                />
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 2: Announcements & Rules Headers */}
        <TabsContent value="announcements" className="space-y-5 pt-4">
          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <span>Announcements Section Header</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Badge Pill Text</label>
                <Input
                  value={String(content.announcementsBadge || '')}
                  onChange={(e) => handleFieldChange('announcementsBadge', e.target.value)}
                  placeholder="e.g. Latest Updates / آخر المستجدات"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Title</label>
                <Input
                  value={String(content.announcementsTitle || '')}
                  onChange={(e) => handleFieldChange('announcementsTitle', e.target.value)}
                  placeholder="e.g. Recent Announcements / الإعلانات الرسمية"
                />
              </div>
            </div>
          </Card>

          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span>Rules & Guidelines Section Header</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Badge Pill Text</label>
                <Input
                  value={String(content.rulesBadge || '')}
                  onChange={(e) => handleFieldChange('rulesBadge', e.target.value)}
                  placeholder="e.g. Guidelines / دليل المسابقة"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Title</label>
                <Input
                  value={String(content.rulesTitle || '')}
                  onChange={(e) => handleFieldChange('rulesTitle', e.target.value)}
                  placeholder="e.g. Competition Guidelines / قواعد المسابقة والشروط"
                />
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 2: Prizes & Rewards */}
        <TabsContent value="prizes" className="space-y-5 pt-4">
          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-primary" />
                  <span>Prizes & Awards Showcase</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Highlight podium awards and rewards on the public landing page.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={content.showPrizes ?? true}
                  onCheckedChange={(val) => handleFieldChange('showPrizes', val)}
                  id="show-prizes-switch"
                />
                <label htmlFor="show-prizes-switch" className="text-xs font-semibold cursor-pointer">
                  Display Section
                </label>
              </div>
            </div>

            {/* Section Headers */}
            <div className="space-y-3 border-b pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Badge Pill Text</label>
                  <Input
                    value={String(content.prizesBadge || '')}
                    onChange={(e) => handleFieldChange('prizesBadge', e.target.value)}
                    placeholder="e.g. Prizes & Recognition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Section Title</label>
                  <Input
                    value={String(content.prizesTitle || '')}
                    onChange={(e) => handleFieldChange('prizesTitle', e.target.value)}
                    placeholder="e.g. Rewards for Excellence"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Subtitle</label>
                <Input
                  value={String(content.prizesSubtitle || '')}
                  onChange={(e) => handleFieldChange('prizesSubtitle', e.target.value)}
                  placeholder="e.g. Top performing engineering teams receive prestigious honors..."
                />
              </div>
            </div>

            <div className="space-y-4">
              {(content.prizes || []).map((prize, idx) => (
                <div key={idx} className="p-4 rounded-lg border bg-card space-y-3 relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                      <Trophy className="h-3.5 w-3.5" />
                      <span>Rank #{prize.rank || idx + 1}</span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemovePrize(idx)}
                      className="text-destructive h-7 w-7 p-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold">Award Title</label>
                      <Input
                        value={prize.title}
                        onChange={(e) => handleUpdatePrize(idx, 'title', e.target.value)}
                        placeholder="e.g. Grand Champion 🥇"
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold">Reward Value / Prize</label>
                      <Input
                        value={prize.reward}
                        onChange={(e) => handleUpdatePrize(idx, 'reward', e.target.value)}
                        placeholder="e.g. 5,000 TND + Cloud Credits"
                        className="text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold">Description</label>
                    <Input
                      value={prize.description}
                      onChange={(e) => handleUpdatePrize(idx, 'description', e.target.value)}
                      placeholder="Brief details about the criteria for this prize"
                      className="text-xs"
                    />
                  </div>
                </div>
              ))}

              <Button type="button" variant="outline" size="sm" onClick={handleAddPrize} className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Prize Category</span>
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 3: Timeline & Schedule */}
        <TabsContent value="timeline" className="space-y-5 pt-4">
          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span>Competition Timeline / Schedule</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Guide participants through key dates, hacking sprints, and pitch presentations.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={content.showTimeline ?? true}
                  onCheckedChange={(val) => handleFieldChange('showTimeline', val)}
                  id="show-timeline-switch"
                />
                <label htmlFor="show-timeline-switch" className="text-xs font-semibold cursor-pointer">
                  Display Section
                </label>
              </div>
            </div>

            {/* Section Headers */}
            <div className="space-y-3 border-b pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Badge Pill Text</label>
                  <Input
                    value={String(content.timelineBadge || '')}
                    onChange={(e) => handleFieldChange('timelineBadge', e.target.value)}
                    placeholder="e.g. Event Roadmap"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Section Title</label>
                  <Input
                    value={String(content.timelineTitle || '')}
                    onChange={(e) => handleFieldChange('timelineTitle', e.target.value)}
                    placeholder="e.g. Competition Stages & Deadlines"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Subtitle</label>
                <Input
                  value={String(content.timelineSubtitle || '')}
                  onChange={(e) => handleFieldChange('timelineSubtitle', e.target.value)}
                  placeholder="e.g. Stay on track with key dates from initial registration to live demo day..."
                />
              </div>
            </div>

            <div className="space-y-4">
              {(content.timeline || []).map((step, idx) => (
                <div key={idx} className="p-4 rounded-lg border bg-card space-y-3 relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{step.phase}</span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveTimeline(idx)}
                      className="text-destructive h-7 w-7 p-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold">Milestone / Title</label>
                      <Input
                        value={step.title}
                        onChange={(e) => handleUpdateTimeline(idx, 'title', e.target.value)}
                        placeholder="e.g. Registration Closes"
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold">Date / Duration</label>
                      <Input
                        value={step.date}
                        onChange={(e) => handleUpdateTimeline(idx, 'date', e.target.value)}
                        placeholder="e.g. October 25, 2026"
                        className="text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold">Milestone Details</label>
                    <Input
                      value={step.description}
                      onChange={(e) => handleUpdateTimeline(idx, 'description', e.target.value)}
                      placeholder="Brief details about what happens in this phase"
                      className="text-xs"
                    />
                  </div>
                </div>
              ))}

              <Button type="button" variant="outline" size="sm" onClick={handleAddTimeline} className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Timeline Milestone</span>
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 4: FAQ */}
        <TabsContent value="faqs" className="space-y-5 pt-4">
          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-primary" />
                  <span>Frequently Asked Questions (FAQ)</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Answer common questions regarding rules, team formation, and submissions.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={content.showFaq ?? true}
                  onCheckedChange={(val) => handleFieldChange('showFaq', val)}
                  id="show-faq-switch"
                />
                <label htmlFor="show-faq-switch" className="text-xs font-semibold cursor-pointer">
                  Display Section
                </label>
              </div>
            </div>

            {/* Section Headers */}
            <div className="space-y-3 border-b pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Badge Pill Text</label>
                  <Input
                    value={String(content.faqBadge || '')}
                    onChange={(e) => handleFieldChange('faqBadge', e.target.value)}
                    placeholder="e.g. Got Questions?"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Section Title</label>
                  <Input
                    value={String(content.faqTitle || '')}
                    onChange={(e) => handleFieldChange('faqTitle', e.target.value)}
                    placeholder="e.g. Frequently Asked Questions"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Subtitle</label>
                <Input
                  value={String(content.faqSubtitle || '')}
                  onChange={(e) => handleFieldChange('faqSubtitle', e.target.value)}
                  placeholder="e.g. Everything you need to know about team eligibility, submission guidelines..."
                />
              </div>
            </div>

            <div className="space-y-4">
              {(content.faqs || []).map((faq, idx) => (
                <div key={idx} className="p-4 rounded-lg border bg-card space-y-3 relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>Question #{idx + 1}</span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveFaq(idx)}
                      className="text-destructive h-7 w-7 p-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold">Question</label>
                    <Input
                      value={faq.question}
                      onChange={(e) => handleUpdateFaq(idx, 'question', e.target.value)}
                      placeholder="e.g. Is registration free of charge?"
                      className="text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold">Answer</label>
                    <Textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => handleUpdateFaq(idx, 'answer', e.target.value)}
                      placeholder="Explain answer clearly..."
                      className="text-xs"
                    />
                  </div>
                </div>
              ))}

              <Button type="button" variant="outline" size="sm" onClick={handleAddFaq} className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Add FAQ Item</span>
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 6: Committee & Organizers */}
        <TabsContent value="committee" className="space-y-5 pt-4">
          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <span>Organizing Team Showcase</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Toggle whether committee members and jury profiles are displayed on the landing page.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={content.showOrganizers ?? true}
                  onCheckedChange={(val) => handleFieldChange('showOrganizers', val)}
                  id="show-organizers-switch"
                />
                <label htmlFor="show-organizers-switch" className="text-xs font-semibold cursor-pointer">
                  Display Section
                </label>
              </div>
            </div>

            {/* Section Headers */}
            <div className="space-y-3 border-b pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Badge Pill Text</label>
                  <Input
                    value={String(content.committeeBadge || '')}
                    onChange={(e) => handleFieldChange('committeeBadge', e.target.value)}
                    placeholder="e.g. The People Behind the Platform"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Section Title</label>
                  <Input
                    value={String(content.committeeTitle || '')}
                    onChange={(e) => handleFieldChange('committeeTitle', e.target.value)}
                    placeholder="e.g. Organizing Committee & Jury"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Section Subtitle</label>
                <Input
                  value={String(content.committeeSubtitle || '')}
                  onChange={(e) => handleFieldChange('committeeSubtitle', e.target.value)}
                  placeholder="e.g. Meet the faculty coordinators, industry jury, and technical mentors..."
                />
              </div>
            </div>

            <div className="p-4 rounded-lg bg-muted/20 border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-foreground">Manage Committee Members & Markdown CVs</h4>
                <p className="text-xs text-muted-foreground">
                  Add jury members, upload photos, and edit individual biographies written in Markdown.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs shrink-0">
                <Link href="/admin/cms/committee">
                  <Users className="h-3.5 w-3.5" />
                  <span>Open Committee Manager</span>
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </Link>
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 7: Bottom CTA & Footer */}
        <TabsContent value="footer" className="space-y-5 pt-4">
          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Bottom Call-to-Action Section</span>
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">CTA Heading</label>
                <Input
                  value={String(content.ctaSectionTitle || '')}
                  onChange={(e) => handleFieldChange('ctaSectionTitle', e.target.value)}
                  placeholder="e.g. Ready to Participate? / هل أنت مستعد للمشاركة؟"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">CTA Subtitle / Description</label>
                <Textarea
                  value={String(content.ctaSectionBody || '')}
                  onChange={(e) => handleFieldChange('ctaSectionBody', e.target.value)}
                  placeholder="e.g. Assemble your team, review the competition rules, and secure your registration..."
                  rows={2}
                />
              </div>
            </div>
          </Card>

          <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
            <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span>Public Footer Configuration</span>
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Brand Description (shown below logo in footer)</label>
                <Textarea
                  value={String(content.footerDescription || '')}
                  onChange={(e) => handleFieldChange('footerDescription', e.target.value)}
                  placeholder="e.g. High-performance, secure, and transparent competition platform engineered for modern academic, technological, and innovation challenges."
                  rows={2}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Footer Copyright & Legal Disclaimer</label>
                <Input
                  value={String(content.footerText || '')}
                  onChange={(e) => handleFieldChange('footerText', e.target.value)}
                  placeholder="e.g. © 2026 Open Tech University. All rights reserved."
                />
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end pt-2 border-t">
        <Button type="submit" disabled={isPending} className="gap-2 font-semibold shadow-md">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Save All Landing Page CMS Changes</span>
        </Button>
      </div>
    </form>
  );
}
