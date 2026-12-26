'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Input, Badge, Button } from '@competition/ui';
import {
  BookMarked,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  Menu,
  X,
  Clock,
  UserCog,
  Code2,
  CheckCircle,
  FileText,
  Shield,
  Layers,
  Database,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import {
  ADMIN_OPS_CHAPTERS,
  DEV_TECH_CHAPTERS,
  type DocChapter,
} from './docs-data';

export function DocsManualViewer() {
  const [activeMode, setActiveMode] = useState<'admin' | 'dev'>('admin');
  const [adminChapterId, setAdminChapterId] = useState<string>(ADMIN_OPS_CHAPTERS[0].id);
  const [devChapterId, setDevChapterId] = useState<string>(DEV_TECH_CHAPTERS[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMobileDocsDrawerOpen, setIsMobileDocsDrawerOpen] = useState<boolean>(false);
  const contentTopRef = useRef<HTMLDivElement>(null);

  // Active chapter list based on selected mode
  const currentChapterList = useMemo(() => {
    return activeMode === 'admin' ? ADMIN_OPS_CHAPTERS : DEV_TECH_CHAPTERS;
  }, [activeMode]);

  const activeChapterId = activeMode === 'admin' ? adminChapterId : devChapterId;

  // Active chapter lookup
  const currentChapterIndex = useMemo(() => {
    const idx = currentChapterList.findIndex((c) => c.id === activeChapterId);
    return idx >= 0 ? idx : 0;
  }, [currentChapterList, activeChapterId]);

  const currentChapter = currentChapterList[currentChapterIndex] || currentChapterList[0];
  const prevChapter = currentChapterIndex > 0 ? currentChapterList[currentChapterIndex - 1] : null;
  const nextChapter =
    currentChapterIndex < currentChapterList.length - 1 ? currentChapterList[currentChapterIndex + 1] : null;

  // Filtered chapters for search
  const filteredChapters = useMemo(() => {
    if (!searchQuery.trim()) return currentChapterList;
    const q = searchQuery.toLowerCase().trim();
    return currentChapterList.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.shortTitle.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [currentChapterList, searchQuery]);

  const handleSelectChapter = (id: string) => {
    if (activeMode === 'admin') {
      setAdminChapterId(id);
    } else {
      setDevChapterId(id);
    }
    setIsMobileDocsDrawerOpen(false);
    contentTopRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSwitchMode = (newMode: 'admin' | 'dev') => {
    setActiveMode(newMode);
    setSearchQuery('');
    contentTopRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleScrollTop = () => {
    contentTopRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const ActiveIcon = currentChapter.icon;

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-screen lg:min-h-0 w-full overflow-hidden bg-[#07090e] text-slate-100">
      {/* Mobile Docs Top Bar Toggle */}
      <div className="lg:hidden w-full flex items-center justify-between p-3 border-b border-slate-800 bg-[#0d111c]/95 backdrop-blur sticky top-0 z-30">
        <button
          type="button"
          onClick={() => setIsMobileDocsDrawerOpen(true)}
          className="flex items-center gap-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
        >
          <Menu className="h-4 w-4 text-primary" />
          <span>
            {activeMode === 'admin' ? '👑 Admin Ops' : '⚡ Dev & Tech'} ({currentChapter.number})
          </span>
        </button>
        <span className="text-xs text-slate-400 font-mono">
          {currentChapterIndex + 1} of {currentChapterList.length}
        </span>
      </div>

      {/* Mobile Drawer Backdrop */}
      {isMobileDocsDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden animate-in fade-in-0 duration-200"
          onClick={() => setIsMobileDocsDrawerOpen(false)}
        />
      )}

      {/* Docked Fixed Secondary Docs Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] border-r border-slate-800/90 bg-[#0d111c] p-4 flex flex-col transition-transform duration-300 ease-in-out lg:static lg:w-80 lg:shrink-0 lg:border-r lg:translate-x-0 ${
          isMobileDocsDrawerOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        } h-full overflow-y-auto scrollbar-none`}
      >
        {/* Sidebar Header with Mode Switcher */}
        <div className="border-b border-slate-800/80 pb-3 mb-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary font-extrabold text-xs uppercase tracking-wider">
              <BookMarked className="h-4 w-4" />
              <span>Operational Manual</span>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileDocsDrawerOpen(false)}
              className="lg:hidden p-1 rounded-md text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Segmented Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => handleSwitchMode('admin')}
              className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all ${
                activeMode === 'admin'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserCog className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">👑 Admin Ops</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('dev')}
              className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all ${
                activeMode === 'dev'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">⚡ Dev & Tech</span>
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative mb-3">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chapters, topics..."
            className="pl-8 h-8 text-xs bg-slate-900/80 border-slate-800 text-white placeholder:text-slate-500"
          />
        </div>

        {/* Chapters List */}
        <div className="space-y-1 overflow-y-auto flex-1 pr-1 font-sans">
          {filteredChapters.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 italic">
              No manual chapters matching search query.
            </div>
          ) : (
            filteredChapters.map((chapter) => {
              const isSelected = chapter.id === activeChapterId;
              const Icon = chapter.icon;

              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => handleSelectChapter(chapter.id)}
                  className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl text-left transition-all ${
                    isSelected
                      ? 'bg-primary/20 text-white border border-primary/40 shadow-sm font-bold'
                      : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <div
                    className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono font-bold uppercase opacity-80">
                        {chapter.number}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono">
                        {chapter.readTime}
                      </span>
                    </div>
                    <p className="text-xs truncate font-medium">{chapter.shortTitle}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Progress Footer in Sidebar */}
        <div className="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Chapter {currentChapterIndex + 1} of {currentChapterList.length}</span>
          <span className="font-mono font-bold text-primary">
            {Math.round(((currentChapterIndex + 1) / currentChapterList.length) * 100)}%
          </span>
        </div>
      </aside>

      {/* Main Reading Panel with Deep Dark High-Contrast Aesthetic */}
      <main className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 scrollbar-none" ref={contentTopRef}>
        {/* Chapter Header Card */}
        <div className="p-6 rounded-2xl border border-slate-800/90 bg-[#101522] space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <Badge className="font-mono text-xs font-bold bg-primary/20 text-primary border-primary/40">
                {currentChapter.number}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono uppercase bg-slate-900 border-slate-800 text-slate-300">
                {activeMode === 'admin' ? '👑 Admin Operations' : '⚡ Developer Architecture'}
              </Badge>
              <span className="flex items-center gap-1 text-xs text-slate-400 font-mono">
                <Clock className="h-3.5 w-3.5" />
                <span>{currentChapter.readTime}</span>
              </span>
            </div>

            <div className="flex flex-wrap gap-1">
              {currentChapter.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-2 py-0.5 rounded-md font-mono text-slate-400 bg-slate-900 border border-slate-800"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0">
                <ActiveIcon className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {currentChapter.title}
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pl-1">
              {currentChapter.summary}
            </p>
          </div>
        </div>

        {/* Chapter Sections */}
        <div className="space-y-6">
          {currentChapter.sections.map((section) => (
            <div
              key={section.id}
              id={section.id}
              className="p-6 rounded-2xl border border-slate-800/90 bg-[#101522] space-y-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span>{section.title}</span>
                </h2>

                {section.adminActionUrl && section.adminActionLabel && (
                  <Link
                    href={section.adminActionUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/30 transition-all shadow-xs group"
                  >
                    <span>{section.adminActionLabel}</span>
                    <ExternalLink className="h-3 w-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>
                )}
              </div>

              {section.content}
            </div>
          ))}
        </div>

        {/* Perfectly Symmetric Previous & Next Chapter Navigation Bar */}
        <div className="pt-6 border-t border-slate-800/90 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Previous Chapter Card */}
            {prevChapter ? (
              <button
                type="button"
                onClick={() => handleSelectChapter(prevChapter.id)}
                className="group flex items-center gap-3.5 p-4 rounded-xl border border-slate-800 bg-[#101522] hover:bg-slate-900 hover:border-primary/50 transition-all text-left shadow-sm"
              >
                <div className="h-9 w-9 rounded-lg bg-slate-800 group-hover:bg-primary group-hover:text-primary-foreground text-slate-300 flex items-center justify-center shrink-0 transition-colors">
                  <ChevronLeft className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Previous Chapter ({prevChapter.number})
                  </span>
                  <span className="block text-sm font-bold text-white truncate group-hover:text-primary transition-colors">
                    {prevChapter.shortTitle}
                  </span>
                </div>
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-3 p-4 rounded-xl border border-slate-800/40 bg-slate-950/40 text-slate-500 text-xs italic">
                <CheckCircle className="h-4 w-4 text-slate-600" />
                <span>Beginning of {activeMode === 'admin' ? 'Admin Operations' : 'Technical Architecture'} Guide</span>
              </div>
            )}

            {/* Next Chapter Card */}
            {nextChapter ? (
              <button
                type="button"
                onClick={() => handleSelectChapter(nextChapter.id)}
                className="group flex items-center justify-between gap-3.5 p-4 rounded-xl border border-slate-800 bg-[#101522] hover:bg-slate-900 hover:border-primary/50 transition-all text-right shadow-sm sm:col-start-2"
              >
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Next Chapter ({nextChapter.number})
                  </span>
                  <span className="block text-sm font-bold text-white truncate group-hover:text-primary transition-colors">
                    {nextChapter.shortTitle}
                  </span>
                </div>
                <div className="h-9 w-9 rounded-lg bg-slate-800 group-hover:bg-primary group-hover:text-primary-foreground text-slate-300 flex items-center justify-center shrink-0 transition-colors">
                  <ChevronRight className="h-5 w-5" />
                </div>
              </button>
            ) : (
              <div className="flex items-center justify-end gap-2 p-4 rounded-xl border border-emerald-500/20 bg-emerald-950/20 text-emerald-400 text-xs font-semibold sm:col-start-2">
                <CheckCircle className="h-4 w-4" />
                <span>Completed All Chapters in this Guide</span>
              </div>
            )}
          </div>

          {/* Quick Back to Top Pill */}
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={handleScrollTop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-slate-400 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-slate-800 transition-colors"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Back to top of chapter</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
