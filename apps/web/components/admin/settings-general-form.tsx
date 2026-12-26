'use client';

import React, { useState, useTransition } from 'react';
import {
  updateGeneralSettingsAction,
  updateCompetitionStatusAction,
  createCompetitionAction,
  switchCompetitionAction,
} from '../../lib/actions/admin';
import { Input, Textarea, Button, Card, Alert, Badge } from '@competition/ui';
import {
  Settings,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Plus,
  RefreshCw,
  Archive,
  Flag,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Calendar,
  History as HistoryIcon,
} from 'lucide-react';
import { AdminHelp } from './admin-help';

interface SettingsGeneralFormProps {
  initialData: {
    competitionId: string;
    name: string;
    description: string;
    status: 'active' | 'completed' | 'archived' | 'draft';
    maxTeams: number;
    maxMembersPerTeam: number;
  };
  allCompetitions?: Array<{
    id: string;
    name: string;
    status: string;
    created_at?: string;
  }>;
}

export function SettingsGeneralForm({
  initialData,
  allCompetitions = [],
}: SettingsGeneralFormProps) {
  const [data, setData] = useState(initialData);
  const [currentStatus, setCurrentStatus] = useState(initialData.status);
  const [showNewCompForm, setShowNewCompForm] = useState(false);
  const [newCompData, setNewCompData] = useState({
    name: '',
    slug: '',
    description: '',
    archiveCurrent: true,
  });

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();
  const [isStatusPending, startStatusTransition] = useTransition();
  const [isNewCompPending, startNewCompTransition] = useTransition();

  // Save General Settings
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.set('name', data.name);
    formData.set('description', data.description);
    formData.set('maxTeams', String(data.maxTeams));
    formData.set('maxMembersPerTeam', String(data.maxMembersPerTeam));

    startTransition(async () => {
      const res = await updateGeneralSettingsAction(formData);
      if (res.success) {
        setNotification({
          type: 'success',
          message: 'General competition settings saved successfully.',
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update settings.',
        });
      }
    });
  };

  // Change Competition Lifecycle Status
  const handleStatusChange = (newStatus: 'active' | 'completed' | 'archived' | 'draft') => {
    if (newStatus === currentStatus) return;
    startStatusTransition(async () => {
      const res = await updateCompetitionStatusAction(newStatus, initialData.competitionId);
      if (res.success) {
        setCurrentStatus(newStatus);
        setNotification({
          type: 'success',
          message: `Competition status successfully updated to "${newStatus}".`,
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update competition status.',
        });
      }
    });
  };

  // Switch to another edition
  const handleSwitchEdition = (compId: string) => {
    if (compId === initialData.competitionId) return;
    startStatusTransition(async () => {
      const res = await switchCompetitionAction(compId);
      if (res.success) {
        window.location.reload();
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to switch competition.',
        });
      }
    });
  };

  // Create new competition edition
  const handleCreateNewCompetition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompData.name.trim()) return;

    const formData = new FormData();
    formData.set('name', newCompData.name);
    formData.set('slug', newCompData.slug);
    formData.set('description', newCompData.description);
    formData.set('archiveCurrent', String(newCompData.archiveCurrent));

    startNewCompTransition(async () => {
      const res = await createCompetitionAction(formData);
      if (res.success) {
        setNotification({
          type: 'success',
          message: res.message || 'New competition edition created successfully!',
        });
        setShowNewCompForm(false);
        window.location.reload();
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to create new competition.',
        });
      }
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-600 text-white font-bold uppercase text-[10px]">Active & Live</Badge>;
      case 'completed':
        return <Badge variant="secondary" className="bg-blue-600/20 text-blue-600 border-blue-500/30 uppercase text-[10px]">Completed</Badge>;
      case 'archived':
        return <Badge variant="outline" className="text-muted-foreground uppercase text-[10px]">Archived</Badge>;
      case 'draft':
        return <Badge variant="secondary" className="bg-amber-500/20 text-amber-500 border-amber-500/30 uppercase text-[10px]">Draft</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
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
            className="text-muted-foreground hover:text-foreground text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </Alert>
      )}

      {/* 1. Competition Lifecycle Status Card */}
      <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Flag className="h-4 w-4 text-primary" />
              <span>Competition Lifecycle Status</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Controls visibility on the public landing page and determines operational state.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-semibold">Current State:</span>
            {getStatusBadge(currentStatus)}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold text-foreground">Select Lifecycle Phase:</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => handleStatusChange('active')}
              disabled={isStatusPending}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                currentStatus === 'active'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'hover:bg-muted/50 border-border text-muted-foreground'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Active</span>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              </div>
              <p className="text-[11px] leading-relaxed opacity-80">
                Live on public website; active registrations and uploads.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange('completed')}
              disabled={isStatusPending}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                currentStatus === 'completed'
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold'
                  : 'hover:bg-muted/50 border-border text-muted-foreground'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Completed</span>
                <span className="h-2 w-2 rounded-full bg-blue-500" />
              </div>
              <p className="text-[11px] leading-relaxed opacity-80">
                Competition concluded; results and leaderboard finalized.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange('archived')}
              disabled={isStatusPending}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                currentStatus === 'archived'
                  ? 'border-zinc-500 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 font-bold'
                  : 'hover:bg-muted/50 border-border text-muted-foreground'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Archived</span>
                <Archive className="h-3 w-3" />
              </div>
              <p className="text-[11px] leading-relaxed opacity-80">
                Historical edition; isolated data safely preserved.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange('draft')}
              disabled={isStatusPending}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                currentStatus === 'draft'
                  ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold'
                  : 'hover:bg-muted/50 border-border text-muted-foreground'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Draft</span>
                <span className="h-2 w-2 rounded-full bg-amber-500" />
              </div>
              <p className="text-[11px] leading-relaxed opacity-80">
                Setup phase; hidden from the public landing page.
              </p>
            </button>
          </div>
        </div>
      </Card>

      {/* 2. General Configuration Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
          <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
            <Settings className="h-4 w-4 text-primary" />
            <span>Competition Metadata</span>
          </h3>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Competition Name *</label>
              <Input
                value={data.name}
                onChange={(e) => setData({ ...data, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Description</label>
              <Textarea
                value={data.description}
                onChange={(e) => setData({ ...data, description: e.target.value })}
                rows={3}
              />
            </div>
          </div>
        </Card>

        <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
          <h3 className="text-sm font-bold border-b pb-2 text-foreground">
            Capacity Constraints
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-semibold">Maximum Teams Allowed *</label>
                <AdminHelp id="max_teams" />
              </div>
              <Input
                type="number"
                value={data.maxTeams}
                onChange={(e) =>
                  setData({ ...data, maxTeams: parseInt(e.target.value || '1', 10) })
                }
                min={1}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Total number of confirmed teams allowed for this competition.
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-semibold">Max Members Per Team *</label>
                <AdminHelp id="max_members_per_team" />
              </div>
              <Input
                type="number"
                value={data.maxMembersPerTeam}
                onChange={(e) =>
                  setData({
                    ...data,
                    maxMembersPerTeam: parseInt(e.target.value || '1', 10),
                  })
                }
                min={1}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Enforced atomically via database row locks and capacity triggers.
              </p>
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isPending} className="gap-2 font-semibold shadow-md">
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save General Settings</span>
          </Button>
        </div>
      </form>

      {/* 3. Launch New Competition Edition Card */}
      <Card className="p-5 border border-primary/30 bg-primary/5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">
                Host a New Competition Edition
              </h3>
            </div>
            <p className="text-xs text-muted-foreground max-w-xl">
              Create a new challenge edition (e.g., 2027 season). Complete database multi-tenancy ensures all teams, submissions, and rules remain strictly isolated.
            </p>
          </div>
          <Button
            type="button"
            variant={showNewCompForm ? 'outline' : 'default'}
            size="sm"
            onClick={() => setShowNewCompForm(!showNewCompForm)}
            className="gap-1.5 text-xs font-semibold shrink-0"
          >
            {showNewCompForm ? (
              <span>Cancel</span>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Create New Edition</span>
              </>
            )}
          </Button>
        </div>

        {showNewCompForm && (
          <form onSubmit={handleCreateNewCompetition} className="pt-4 border-t space-y-4 animate-in fade-in-50">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">New Competition Name *</label>
                <Input
                  value={newCompData.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    const autoSlug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                    setNewCompData({ ...newCompData, name: val, slug: autoSlug });
                  }}
                  placeholder="e.g. National AI Challenge 2027"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">URL Identifier Slug *</label>
                <Input
                  value={newCompData.slug}
                  onChange={(e) => setNewCompData({ ...newCompData, slug: e.target.value })}
                  placeholder="e.g. national-ai-2027"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Description</label>
              <Textarea
                value={newCompData.description}
                onChange={(e) => setNewCompData({ ...newCompData, description: e.target.value })}
                placeholder="Brief summary of this edition..."
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2 p-3 rounded-lg bg-card border text-xs">
              <input
                type="checkbox"
                id="archive-current-cb"
                checked={newCompData.archiveCurrent}
                onChange={(e) => setNewCompData({ ...newCompData, archiveCurrent: e.target.checked })}
                className="rounded border-border"
              />
              <label htmlFor="archive-current-cb" className="font-semibold cursor-pointer select-none">
                Archive current competition ({initialData.name}) and make the new one active immediately.
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowNewCompForm(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isNewCompPending}
                className="gap-2 font-semibold shadow-md"
              >
                {isNewCompPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>Launch & Switch to New Edition</span>
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* 4. All Registered Editions & Switcher Card */}
      {allCompetitions.length > 1 && (
        <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <HistoryIcon className="h-4 w-4 text-primary" />
                <span>All Editions in Your Organization</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Switch between active and historical competitions to review submissions and rosters.
              </p>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              {allCompetitions.length} Editions
            </Badge>
          </div>

          <div className="space-y-2">
            {allCompetitions.map((comp) => {
              const isCurrent = comp.id === initialData.competitionId;

              return (
                <div
                  key={comp.id}
                  className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    isCurrent
                      ? 'border-primary/60 bg-primary/10 shadow-2xs'
                      : 'bg-card hover:bg-muted/30'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground">{comp.name}</span>
                      {getStatusBadge(comp.status)}
                      {isCurrent && (
                        <Badge variant="default" className="text-[10px] py-0 px-1.5 font-bold">
                          Viewing Now
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      ID: {comp.id}
                    </p>
                  </div>

                  {!isCurrent && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleSwitchEdition(comp.id)}
                      disabled={isStatusPending}
                      className="gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <span>Switch to this Edition</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
