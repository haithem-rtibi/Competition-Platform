'use client';

import React, { useState, useTransition } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Badge,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Switch,
  Alert,
  AlertDescription,
} from '@competition/ui';
import {
  Gavel,
  UserPlus,
  Trash2,
  Lock,
  EyeOff,
  Users,
  CheckCircle2,
  Clock,
  Layers,
  ShieldAlert,
  Sliders,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  createJudgeAction,
  deleteJudgeAction,
  updateReviewSettingsAction,
} from '../../lib/actions/judge';
import type { ReviewMode } from '@competition/core';

export interface JudgeItem {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  assignedAt: string;
  completedEvaluations: number;
  activeClaims: number;
}

export interface ReviewSettingsData {
  reviewMode: ReviewMode;
  requiredReviewsPerTeam: number;
  claimLockMinutes: number;
  blindReviewing: boolean;
  allowJudgeClaiming: boolean;
}

interface JudgesManagerProps {
  initialJudges: JudgeItem[];
  settings: ReviewSettingsData;
  totalSubmissions: number;
  criteriaCount: number;
}

export function JudgesManager({
  initialJudges,
  settings: initialSettings,
  totalSubmissions,
  criteriaCount,
}: JudgesManagerProps) {
  const [settings, setSettings] = useState<ReviewSettingsData>(initialSettings);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deleteJudgeTarget, setDeleteJudgeTarget] = useState<JudgeItem | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isSavingSettings, startSavingSettings] = useTransition();
  const [isCreatingJudge, startCreatingJudge] = useTransition();
  const [isDeletingJudge, startDeletingJudge] = useTransition();

  // Add Judge Form States
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [addErrors, setAddErrors] = useState<Record<string, string[]>>({});

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const formData = new FormData();
    formData.append('reviewMode', settings.reviewMode);
    formData.append('requiredReviewsPerTeam', String(settings.requiredReviewsPerTeam));
    formData.append('claimLockMinutes', String(settings.claimLockMinutes));
    formData.append('blindReviewing', String(settings.blindReviewing));
    formData.append('allowJudgeClaiming', String(settings.allowJudgeClaiming));

    startSavingSettings(async () => {
      const res = await updateReviewSettingsAction(null, formData);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message || 'Review settings updated.' });
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to update review settings.' });
      }
    });
  };

  const handleCreateJudge = (e: React.FormEvent) => {
    e.preventDefault();
    setAddErrors({});
    setFeedback(null);

    const formData = new FormData();
    formData.append('fullName', newFullName);
    formData.append('email', newEmail);
    formData.append('password', newPassword);

    startCreatingJudge(async () => {
      const res = await createJudgeAction(null, formData);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message || 'Reviewer added successfully.' });
        setIsAddOpen(false);
        setNewFullName('');
        setNewEmail('');
        setNewPassword('');
      } else {
        if (res.fieldErrors) {
          setAddErrors(res.fieldErrors);
        }
        setFeedback({ type: 'error', message: res.error || 'Failed to add reviewer.' });
      }
    });
  };

  const handleDeleteJudge = () => {
    if (!deleteJudgeTarget) return;
    setFeedback(null);

    startDeletingJudge(async () => {
      const res = await deleteJudgeAction(deleteJudgeTarget.id);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message || 'Reviewer removed.' });
        setDeleteJudgeTarget(null);
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to remove reviewer.' });
      }
    });
  };

  const getModeTitle = (mode: ReviewMode) => {
    switch (mode) {
      case 'quota_consensus':
        return 'Consensus Quota';
      case 'exclusive_claim':
        return 'Exclusive Claim & Lock';
      case 'open_review':
        return 'Open Evaluation';
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner & Feedback */}
      {feedback && (
        <Alert
          className={
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-destructive/10 border-destructive/30 text-destructive'
          }
        >
          <AlertDescription className="font-medium flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border/60 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Active Reviewers
                </p>
                <p className="text-2xl font-bold mt-1 text-foreground">
                  {initialJudges.length}
                </p>
              </div>
              <div className="p-3 bg-primary/10 rounded-xl text-primary">
                <Gavel className="h-5 w-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Assigned evaluators with judge access
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/60 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Review Architecture
                </p>
                <p className="text-sm font-bold mt-1 text-foreground">
                  {getModeTitle(settings.reviewMode)}
                </p>
              </div>
              <div className="p-3 bg-purple-500/10 rounded-xl text-purple-600 dark:text-purple-400">
                <Layers className="h-5 w-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {settings.reviewMode === 'quota_consensus'
                ? `${settings.requiredReviewsPerTeam} evaluations per team required`
                : settings.reviewMode === 'exclusive_claim'
                  ? 'One judge per project locked'
                  : 'Open evaluations without limits'}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/60 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Lock Expiration
                </p>
                <p className="text-2xl font-bold mt-1 text-foreground">
                  {settings.claimLockMinutes} <span className="text-sm font-medium text-muted-foreground">min</span>
                </p>
              </div>
              <div className="p-3 bg-amber-500/10 rounded-xl text-amber-600 dark:text-amber-400">
                <Clock className="h-5 w-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Auto-releases if unfinished
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/60 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Submissions Pool
                </p>
                <p className="text-2xl font-bold mt-1 text-foreground">
                  {totalSubmissions}
                </p>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Across {criteriaCount} scoring criteria
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Review Workflow Architecture Configuration */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sliders className="h-5 w-5 text-primary" />
                Review Workflow & Locking Rules
              </CardTitle>
              <CardDescription>
                Configure how project submissions are claimed, locked, and evaluated by judges.
              </CardDescription>
            </div>
            <Badge variant="outline" className="w-fit border-primary/30 text-primary">
              Multi-Mode Engine
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-6">
            {/* Mode Selector Cards */}
            <div>
              <label className="text-sm font-semibold text-foreground block mb-3">
                Evaluation Paradigm (Review Mode)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Quota Consensus */}
                <div
                  onClick={() => setSettings((s) => ({ ...s, reviewMode: 'quota_consensus' }))}
                  className={`cursor-pointer rounded-xl p-4 border transition-all duration-200 flex flex-col justify-between ${
                    settings.reviewMode === 'quota_consensus'
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs'
                      : 'border-border/60 hover:border-border hover:bg-muted/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm text-foreground flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" />
                        Quota Consensus
                      </span>
                      {settings.reviewMode === 'quota_consensus' && (
                        <Badge className="bg-primary text-primary-foreground text-2xs py-0">Active</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Requires exactly <strong>N</strong> independent judge evaluations per project.
                      Calculates official leaderboard rank from the consensus average.
                    </p>
                  </div>
                  {settings.reviewMode === 'quota_consensus' && (
                    <div className="mt-4 pt-3 border-t border-border/40">
                      <label className="text-2xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                        Required Reviews Per Team:
                      </label>
                      <Input
                        type="number"
                        min="1"
                        max="10"
                        value={settings.requiredReviewsPerTeam}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            requiredReviewsPerTeam: parseInt(e.target.value, 10) || 1,
                          }))
                        }
                        className="h-8 text-sm"
                      />
                    </div>
                  )}
                </div>

                {/* 2. Exclusive Claim & Lock */}
                <div
                  onClick={() => setSettings((s) => ({ ...s, reviewMode: 'exclusive_claim' }))}
                  className={`cursor-pointer rounded-xl p-4 border transition-all duration-200 flex flex-col justify-between ${
                    settings.reviewMode === 'exclusive_claim'
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs'
                      : 'border-border/60 hover:border-border hover:bg-muted/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm text-foreground flex items-center gap-2">
                        <Lock className="h-4 w-4 text-amber-500" />
                        Exclusive Claim
                      </span>
                      {settings.reviewMode === 'exclusive_claim' && (
                        <Badge className="bg-primary text-primary-foreground text-2xs py-0">Active</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Each project is locked by one judge at a time. Other reviewers see it as claimed and
                      cannot grade it simultaneously, preventing duplicate effort.
                    </p>
                  </div>
                </div>

                {/* 3. Open Review */}
                <div
                  onClick={() => setSettings((s) => ({ ...s, reviewMode: 'open_review' }))}
                  className={`cursor-pointer rounded-xl p-4 border transition-all duration-200 flex flex-col justify-between ${
                    settings.reviewMode === 'open_review'
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs'
                      : 'border-border/60 hover:border-border hover:bg-muted/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm text-foreground flex items-center gap-2">
                        <Layers className="h-4 w-4 text-purple-500" />
                        Open Evaluation
                      </span>
                      {settings.reviewMode === 'open_review' && (
                        <Badge className="bg-primary text-primary-foreground text-2xs py-0">Active</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      No claiming lock or quota limit. Any authorized reviewer can grade any project
                      at any point during the judging window.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Fine-Tuning Switches & Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-border/40">
              {/* Lock Expiration */}
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">
                  Claim Lock Expiration (Minutes)
                </label>
                <div className="relative">
                  <Input
                    type="number"
                    min="5"
                    max="1440"
                    value={settings.claimLockMinutes}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        claimLockMinutes: parseInt(e.target.value, 10) || 60,
                      }))
                    }
                    className="pr-12"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-medium pointer-events-none">
                    min
                  </span>
                </div>
                <p className="text-2xs text-muted-foreground mt-1">
                  If a judge claims a project but does not submit, the lock expires automatically.
                </p>
              </div>

              {/* Blind Reviewing Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20">
                <div className="space-y-0.5 pr-2">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                    Blind Reviewing
                  </label>
                  <p className="text-2xs text-muted-foreground">
                    Hides team names & university details from judges during scoring to eliminate bias.
                  </p>
                </div>
                <Switch
                  checked={settings.blindReviewing}
                  onCheckedChange={(checked) =>
                    setSettings((s) => ({ ...s, blindReviewing: checked }))
                  }
                />
              </div>

              {/* Allow Judge Self-Assignment Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20">
                <div className="space-y-0.5 pr-2">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground" />
                    Self-Assignment
                  </label>
                  <p className="text-2xs text-muted-foreground">
                    Allow judges to claim unreviewed projects directly from the portal queue.
                  </p>
                </div>
                <Switch
                  checked={settings.allowJudgeClaiming}
                  onCheckedChange={(checked) =>
                    setSettings((s) => ({ ...s, allowJudgeClaiming: checked }))
                  }
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={isSavingSettings} className="gap-2">
                {isSavingSettings ? 'Saving Settings...' : 'Save Review Workflow Rules'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Reviewers Directory Table */}
      <Card className="border-border/60 shadow-xs">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Assigned Judges & Evaluators Directory
              </CardTitle>
              <CardDescription>
                Manage referee accounts with judging permissions for this competition.
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddOpen(true)} className="gap-2 shrink-0">
              <UserPlus className="h-4 w-4" />
              Add Reviewer / Judge
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {initialJudges.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-border/60 rounded-xl">
              <Gavel className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-foreground">No Reviewers Appointed Yet</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
                Create reviewer accounts so committee members and evaluators can log in and score project deliverables.
              </p>
              <Button onClick={() => setIsAddOpen(true)} size="sm" variant="outline" className="gap-1.5">
                <UserPlus className="h-4 w-4" />
                Create First Judge Account
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-border/60 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border/60 text-muted-foreground uppercase text-2xs font-semibold">
                    <tr>
                      <th className="py-3 px-4">Reviewer</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Active Claims</th>
                      <th className="py-3 px-4">Completed Reviews</th>
                      <th className="py-3 px-4">Appointed On</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {initialJudges.map((judge) => (
                      <tr key={judge.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                              {judge.fullName.charAt(0) || 'J'}
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">{judge.fullName}</p>
                              <Badge variant="outline" className="text-2xs py-0 mt-0.5 border-primary/20 text-primary">
                                Official Judge
                              </Badge>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-muted-foreground">
                          {judge.email}
                        </td>
                        <td className="py-3 px-4">
                          {judge.activeClaims > 0 ? (
                            <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-2xs">
                              {judge.activeClaims} locked
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">None</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="secondary" className="text-2xs font-semibold">
                            {judge.completedEvaluations} evaluated
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {new Date(judge.assignedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteJudgeTarget(judge)}
                            className="text-destructive hover:bg-destructive/10 h-8 px-2"
                            title="Revoke Reviewer Role"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Judge Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Add Reviewer / Judge Account
            </DialogTitle>
            <DialogDescription>
              Create credentials for an evaluator to sign in at{' '}
              <code className="text-xs bg-muted px-1.5 py-0.5 rounded text-foreground">/login</code> and access the judging portal.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateJudge} className="space-y-4 py-2">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Full Name
              </label>
              <Input
                placeholder="Dr. Sarah Mansour"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                required
              />
              {addErrors.fullName && (
                <p className="text-2xs text-destructive mt-1">{addErrors.fullName[0]}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Email Address
              </label>
              <Input
                type="email"
                placeholder="judge@university.edu"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
              {addErrors.email && (
                <p className="text-2xs text-destructive mt-1">{addErrors.email[0]}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Password
              </label>
              <Input
                type="password"
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
              />
              {addErrors.password && (
                <p className="text-2xs text-destructive mt-1">{addErrors.password[0]}</p>
              )}
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                disabled={isCreatingJudge}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingJudge} className="gap-2">
                {isCreatingJudge ? 'Creating...' : 'Provision Reviewer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteJudgeTarget}
        onOpenChange={(open) => !open && setDeleteJudgeTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" />
              Revoke Reviewer Access
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to revoke judging privileges for{' '}
              <strong>{deleteJudgeTarget?.fullName}</strong> ({deleteJudgeTarget?.email})?
              Any currently active claimed submission locks held by this reviewer will be immediately released.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteJudgeTarget(null)}
              disabled={isDeletingJudge}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteJudge}
              disabled={isDeletingJudge}
              className="gap-2"
            >
              {isDeletingJudge ? 'Revoking...' : 'Revoke Judge Role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
