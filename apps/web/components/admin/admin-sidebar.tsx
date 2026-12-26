'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { switchCompetitionAction } from '../../lib/actions/admin';
import {
  LayoutDashboard,
  Kanban,
  Users,
  UserCheck,
  UploadCloud,
  FileText,
  Palette,
  BookOpen,
  Bell,
  Settings,
  Calendar,
  Clock,
  ListPlus,
  ToggleLeft,
  ShieldAlert,
  History,
  BookMarked,
  ExternalLink,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Shield,
  Award,
  Sliders,
  Trophy,
  Gavel,
} from 'lucide-react';
import { Button, Badge } from '@competition/ui';
import { ThemeToggle } from '../public/theme-toggle';

interface AdminSidebarProps {
  competitionName: string;
  userEmail: string;
  competitions?: Array<{ id: string; name: string; status: string }>;
  activeCompetitionId?: string;
}

export function AdminSidebar({
  competitionName,
  userEmail,
  competitions,
  activeCompetitionId,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSwitching, startSwitch] = useTransition();

  // Auto-collapse sidebar to icon-only mode when browsing the Operational Manual
  React.useEffect(() => {
    if (pathname?.startsWith('/admin/docs')) {
      setIsCollapsed(true);
    }
  }, [pathname]);

  const handleSwitchComp = (newId: string) => {
    if (newId === activeCompetitionId) return;
    startSwitch(async () => {
      await switchCompetitionAction(newId);
      window.location.reload();
    });
  };

  const navSections = [
    {
      title: 'Operations',
      items: [
        { href: '/admin', label: 'Executive Overview', icon: LayoutDashboard },
        { href: '/admin/teams', label: 'Team Board (DND)', icon: Kanban },
        { href: '/admin/members', label: 'Roster Directory', icon: Users },
        { href: '/admin/registrations', label: 'Registrations Queue', icon: UserCheck },
        { href: '/admin/submissions', label: 'Project Submissions', icon: UploadCloud },
      ],
    },
    {
      title: 'Scoring & Leaderboard',
      items: [
        { href: '/admin/judges', label: 'Judges & Reviews', icon: Gavel },
        { href: '/admin/scores', label: 'Evaluation Matrix', icon: Award },
        { href: '/admin/scores/criteria', label: 'Scoring Criteria', icon: Sliders },
        { href: '/admin/leaderboard', label: 'Leaderboard Settings', icon: Trophy },
      ],
    },
    {
      title: 'Content Management',
      items: [
        { href: '/admin/cms/landing', label: 'Landing Page CMS', icon: FileText },
        { href: '/admin/cms/committee', label: 'Organizing Team', icon: Users },
        { href: '/admin/cms/branding', label: 'Branding & Themes', icon: Palette },
        { href: '/admin/cms/rules', label: 'Official Rules', icon: BookOpen },
        { href: '/admin/cms/announcements', label: 'Announcements', icon: Bell },
      ],
    },
    {
      title: 'Competition Settings',
      items: [
        { href: '/admin/competition/general', label: 'General Configuration', icon: Settings },
        { href: '/admin/competition/schedule', label: 'Schedule & Deadlines', icon: Calendar },
        { href: '/admin/competition/submission-fields', label: 'Custom Fields', icon: ListPlus },
        { href: '/admin/competition/features', label: 'Feature Flags', icon: ToggleLeft },
      ],
    },
    {
      title: 'Security & Integrity',
      items: [
        { href: '/admin/security/captcha', label: 'CAPTCHA Protection', icon: ShieldAlert },
        { href: '/admin/security/audit-logs', label: 'Immutable Audit Logs', icon: History },
      ],
    },
    {
      title: 'Documentation',
      items: [
        { href: '/admin/docs', label: 'Admin Ops Manual', icon: BookMarked },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Top Header: Modern button on the LEFT, clean without text */}
      <header className="lg:hidden flex items-center justify-between px-4 py-2.5 border-b bg-card/90 backdrop-blur-md sticky top-0 z-30 w-full shrink-0 shadow-2xs">
        <button
          type="button"
          onClick={() => setIsOpenMobile(true)}
          className="p-2 rounded-xl bg-muted/70 hover:bg-muted text-foreground hover:text-primary transition-all duration-200 border border-border/50 shadow-2xs flex items-center justify-center"
          aria-label="Open Navigation Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </header>

      {/* Backdrop for mobile drawer */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden animate-in fade-in-0 duration-200"
          onClick={() => setIsOpenMobile(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-full border-r bg-card flex flex-col transition-[width,transform] duration-300 ease-in-out overflow-x-hidden ${
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        } ${
          isOpenMobile
            ? 'translate-x-0 shadow-2xl w-72 max-w-[85vw]'
            : '-translate-x-full lg:translate-x-0'
        } lg:static lg:h-full lg:max-h-screen lg:shrink-0`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b shrink-0">
          {/* Header row */}
          <div className="flex items-center justify-between">
            <div
              className={`flex items-center gap-2 text-primary font-extrabold text-sm tracking-tight ${
                isCollapsed ? 'lg:justify-center w-full lg:w-auto' : ''
              }`}
              title="Admin Console"
            >
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Shield className="h-4.5 w-4.5" />
              </div>
              <span className={`whitespace-nowrap ${isCollapsed ? 'lg:hidden inline' : 'inline'}`}>
                Admin Console
              </span>
            </div>

            <div className="flex items-center gap-1">
              <Badge
                variant="outline"
                className={`text-[10px] font-mono px-1.5 py-0 ${isCollapsed ? 'lg:hidden' : 'hidden sm:inline-flex'}`}
              >
                v1.0
              </Badge>

              {/* Desktop Collapse/Expand Toggle Button */}
              <button
                type="button"
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="hidden lg:flex p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
                title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              >
                {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              </button>

              {/* Mobile Close Button on the right of the drawer */}
              <button
                type="button"
                onClick={() => setIsOpenMobile(false)}
                className="lg:hidden p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60"
                aria-label="Close Sidebar"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* Subtitle / Competition Name or Switcher */}
          {competitions && competitions.length > 1 ? (
            <div className={`mt-2 ${isCollapsed ? 'lg:hidden' : 'block'}`}>
              <label className="text-[10px] uppercase font-bold text-muted-foreground/80 block mb-1">
                Active Edition
              </label>
              <select
                value={activeCompetitionId}
                onChange={(e) => handleSwitchComp(e.target.value)}
                disabled={isSwitching}
                className="w-full text-xs font-semibold rounded-md border bg-muted/40 py-1 px-1.5 focus:outline-hidden text-foreground cursor-pointer"
              >
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className={`flex items-center justify-between gap-1.5 mt-1.5 ${isCollapsed ? 'lg:hidden' : 'flex'}`}>
              <p
                className="text-xs font-semibold text-foreground truncate"
                title={competitionName}
              >
                {competitionName}
              </p>
              {competitions?.[0] && (
                <Badge
                  variant={competitions[0].status === 'active' ? 'default' : 'secondary'}
                  className="text-[9px] px-1.5 py-0 uppercase shrink-0"
                >
                  {competitions[0].status}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden p-3 space-y-4 text-xs">
          {navSections.map((section, sIdx) => (
            <div key={section.title} className="space-y-1">
              {/* Section title */}
              <p
                className={`text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 px-2 py-1 ${
                  isCollapsed ? 'lg:hidden block' : 'block'
                }`}
              >
                {section.title}
              </p>

              {/* Collapsed divider on desktop */}
              {isCollapsed && sIdx > 0 && (
                <div className="hidden lg:block border-t border-border/50 my-2 mx-1" />
              )}

              {section.items.map((item) => {
                const isActive =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpenMobile(false)}
                    title={isCollapsed ? item.label : undefined}
                    className={`flex items-center rounded-lg font-medium transition-all ${
                      isCollapsed
                        ? 'lg:justify-center lg:p-2.5 gap-2.5 px-2.5 py-2'
                        : 'gap-2.5 px-2.5 py-2'
                    } ${
                      isActive
                        ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-primary-foreground' : 'text-muted-foreground'
                      }`}
                    />
                    <span
                      className={`truncate whitespace-nowrap ${
                        isCollapsed ? 'lg:hidden inline' : 'inline'
                      }`}
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="p-3 border-t bg-muted/20 space-y-2 shrink-0">
          {/* Desktop Collapsed Footer */}
          {isCollapsed ? (
            <div className="hidden lg:flex flex-col items-center gap-2">
              <Link
                href="/"
                target="_blank"
                className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                title="View Public Site"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
              <form action="/api/auth/logout" method="POST" className="w-full">
                <button
                  type="submit"
                  className="w-full p-2 rounded-lg flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4 text-destructive" />
                </button>
              </form>
            </div>
          ) : null}

          {/* Expanded (or Mobile) Footer */}
          <div className={isCollapsed ? 'lg:hidden space-y-2' : 'space-y-2'}>
            <div className="flex items-center justify-between px-2 text-[11px] text-muted-foreground">
              <span className="truncate max-w-[140px]" title={userEmail}>
                {userEmail}
              </span>
              <div className="flex items-center gap-1.5">
                <Link
                  href="/"
                  target="_blank"
                  className="text-primary hover:underline flex items-center gap-0.5 text-[10px]"
                  title="View Public Website"
                >
                  <span>Site</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Red Sign Out Button */}
            <form action="/api/auth/logout" method="POST">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="w-full h-8 text-xs font-semibold text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/60 justify-center gap-1.5 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5 text-destructive" />
                <span>Sign Out</span>
              </Button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
