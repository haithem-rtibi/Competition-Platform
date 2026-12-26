'use client';

import React, { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Textarea,
  Badge,
  Alert,
  AlertDescription,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@competition/ui';
import {
  Gavel,
  ArrowLeft,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Unlock,
  ExternalLink,
  Sliders,
  Sparkles,
  EyeOff,
  Save,
} from 'lucide-react';
import { MarkdownPreview } from '@/components/leader/markdown-preview';
import { submitEvaluationAction, releaseSubmissionAction } from '../../lib/actions/judge';

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export interface EvaluationCriterionItem {
  id: string;
  name: string;
  description: string | null;
  weight: number;
  maxScore: number;
  displayOrder: number;
}

export interface ExistingCriterionScore {
  criteriaId: string;
  score: number;
  notes: string | null;
}

interface EvaluationWorkspaceProps {
  teamId: string;
  displayName: string;
  githubUrl: string;
  documentationContent: string;
  documentationFileName: string;
  customFields: Record<string, unknown>;
  criteria: EvaluationCriterionItem[];
  existingScores: ExistingCriterionScore[];
  existingFeedback: string | null;
  assignmentStatus: 'claimed' | 'completed' | 'released';
  expiresAt: string | null;
  blindReviewing: boolean;
}

export function EvaluationWorkspace({
  teamId,
  displayName,
  githubUrl,
  documentationContent,
  documentationFileName,
  customFields,
  criteria,
  existingScores,
  existingFeedback,
  assignmentStatus: initialStatus,
  expiresAt,
  blindReviewing,
}: EvaluationWorkspaceProps) {
  const router = useRouter();

  // Initialize scores map from existing scores
  const [scores, setScores] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    criteria.forEach((c) => {
      const found = existingScores.find((s) => s.criteriaId === c.id);
      initial[c.id] = found ? found.score : 0;
    });
    return initial;
  });

  const [notes, setNotes] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    criteria.forEach((c) => {
      const found = existingScores.find((s) => s.criteriaId === c.id);
      initial[c.id] = found?.notes || '';
    });
    return initial;
  });

  const [feedback, setFeedback] = useState(existingFeedback || '');
  const [status, setStatus] = useState(initialStatus);

  const [isReleaseDialogOpen, setIsReleaseDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'deliverables' | 'documentation'>('documentation');

  const [resultAlert, setResultAlert] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isSubmitting, startSubmitting] = useTransition();
  const [isReleasing, startReleasing] = useTransition();

  // Calculate weighted totals
  const totalEarnedWeighted = criteria.reduce((sum, c) => {
    const s = scores[c.id] ?? 0;
    return sum + s * c.weight;
  }, 0);

  const totalPossibleWeighted = criteria.reduce((sum, c) => {
    return sum + c.maxScore * c.weight;
  }, 0);

  const percentage =
    totalPossibleWeighted > 0
      ? (totalEarnedWeighted / totalPossibleWeighted) * 100
      : 0;

  // Lock expiry timer
  const [timeLeftMinutes, setTimeLeftMinutes] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) return;

    const calculateTimeLeft = () => {
      const diffMs = new Date(expiresAt).getTime() - Date.now();
      const mins = Math.max(0, Math.ceil(diffMs / 60000));
      setTimeLeftMinutes(mins);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 30000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleScoreChange = (criteriaId: string, valueStr: string, maxScore: number) => {
    let num = parseFloat(valueStr);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > maxScore) num = maxScore;

    setScores((prev) => ({ ...prev, [criteriaId]: num }));
  };

  const handleSubmitEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    setResultAlert(null);

    const scoresPayload = criteria.map((c) => ({
      criteriaId: c.id,
      score: scores[c.id] ?? 0,
      notes: notes[c.id]?.trim() || undefined,
    }));

    startSubmitting(async () => {
      const res = await submitEvaluationAction(teamId, scoresPayload, feedback);
      if (res.success) {
        setResultAlert({
          type: 'success',
          message: res.message || 'Evaluation submitted successfully! Review completed.',
        });
        setStatus('completed');
      } else {
        setResultAlert({
          type: 'error',
          message: res.error || 'Failed to submit evaluation.',
        });
      }
    });
  };

  const handleReleaseClaim = () => {
    setResultAlert(null);
    startReleasing(async () => {
      const res = await releaseSubmissionAction(teamId);
      if (res.success) {
        router.push('/judge');
      } else {
        setResultAlert({
          type: 'error',
          message: res.error || 'Failed to release claim.',
        });
        setIsReleaseDialogOpen(false);
      }
    });
  };

  return (
    <div className="space-y-6 max-w-full">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Link href="/judge">
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              Review Queue
            </Button>
          </Link>
          <div className="h-4 w-px bg-border/60" />
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Gavel className="h-5 w-5 text-primary" />
              {displayName}
            </h1>
            {blindReviewing && (
              <Badge variant="outline" className="text-2xs border-amber-500/30 text-amber-600 dark:text-amber-400 gap-1">
                <EyeOff className="h-3 w-3" />
                Blind Masked
              </Badge>
            )}
            {status === 'completed' ? (
              <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-2xs gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Evaluation Completed
              </Badge>
            ) : (
              <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-2xs gap-1">
                <Clock className="h-3 w-3" />
                Active Claim
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {timeLeftMinutes !== null && status !== 'completed' && (
            <div className={`px-3 py-1 rounded-lg border text-xs flex items-center gap-1.5 ${
              timeLeftMinutes <= 15
                ? 'border-destructive/40 bg-destructive/10 text-destructive font-semibold'
                : 'border-border/60 bg-muted/30 text-muted-foreground'
            }`}>
              <Clock className="h-3.5 w-3.5" />
              <span>Lock: {timeLeftMinutes}m left</span>
            </div>
          )}

          {status !== 'completed' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsReleaseDialogOpen(true)}
              className="text-xs text-muted-foreground hover:text-destructive gap-1.5"
            >
              <Unlock className="h-3.5 w-3.5" />
              Release Claim
            </Button>
          )}
        </div>
      </div>

      {/* Result feedback */}
      {resultAlert && (
        <Alert
          className={
            resultAlert.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-destructive/10 border-destructive/30 text-destructive'
          }
        >
          <AlertDescription className="font-medium flex items-center gap-2">
            {resultAlert.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            {resultAlert.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Split Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Deliverables (GitHub, Docs & Custom Fields) - 7 Cols */}
        <div className="lg:col-span-7 space-y-5">
          {/* Deliverable Metadata Card */}
          <Card className="border-border/60 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center justify-between">
                <span>Submitted Deliverables</span>
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-mono"
                >
                  <GithubIcon className="h-4 w-4" />
                  View GitHub Repository
                  <ExternalLink className="h-3 w-3" />
                </a>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {/* Custom Deliverable Fields if any */}
              {Object.keys(customFields || {}).length > 0 && (
                <div className="p-3 bg-muted/30 rounded-xl border border-border/40 space-y-2">
                  <span className="text-2xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    Custom Deliverable Fields:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {Object.entries(customFields).map(([key, val]) => (
                      <div key={key} className="bg-card p-2 rounded-lg border border-border/40">
                        <span className="font-semibold text-foreground capitalize block text-2xs">
                          {key.replace(/_/g, ' ')}
                        </span>
                        {String(val).startsWith('http') ? (
                          <a
                            href={String(val)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline text-2xs truncate block font-mono mt-0.5"
                          >
                            {String(val)}
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-2xs block truncate mt-0.5">
                            {String(val)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Markdown Documentation Viewer */}
          <Card className="border-border/60 shadow-xs">
            <CardHeader className="pb-3 border-b border-border/40">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold">
                    Architecture & Technical Documentation
                  </CardTitle>
                </div>
                {documentationFileName && (
                  <Badge variant="secondary" className="font-mono text-2xs">
                    {documentationFileName}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-4 max-h-[700px] overflow-y-auto">
              <MarkdownPreview content={documentationContent} />
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Scoring Form & Feedback - 5 Cols */}
        <div className="lg:col-span-5 space-y-5 sticky top-20">
          <Card className="border-border/60 shadow-sm">
            <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-primary" />
                  Official Evaluation Rubric
                </CardTitle>
                <div className="text-right">
                  <span className="text-xs text-muted-foreground">Weighted Score</span>
                  <p className="text-lg font-bold text-primary leading-none">
                    {totalEarnedWeighted.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      / {totalPossibleWeighted.toFixed(0)} ({percentage.toFixed(1)}%)
                    </span>
                  </p>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              <form onSubmit={handleSubmitEvaluation} className="space-y-5">
                {/* Scoring Criteria Inputs */}
                <div className="space-y-4">
                  {criteria.map((c) => {
                    const currentVal = scores[c.id] ?? 0;
                    return (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-xl border border-border/60 bg-card hover:border-border transition-colors space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-semibold text-xs text-foreground block">
                              {c.name}
                            </span>
                            {c.description && (
                              <p className="text-2xs text-muted-foreground mt-0.5 leading-relaxed">
                                {c.description}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <Badge variant="outline" className="text-2xs py-0 font-mono">
                              Weight: {c.weight}x
                            </Badge>
                          </div>
                        </div>

                        {/* Numeric score input with max display */}
                        <div className="flex items-center gap-3 pt-1">
                          <div className="relative flex-1">
                            <Input
                              type="number"
                              step="0.5"
                              min="0"
                              max={c.maxScore}
                              value={currentVal}
                              onChange={(e) => handleScoreChange(c.id, e.target.value, c.maxScore)}
                              className="text-right font-mono font-bold text-sm h-9 pr-14"
                              required
                            />
                            <span className="absolute right-3 top-2 text-xs text-muted-foreground font-mono pointer-events-none">
                              / {c.maxScore}
                            </span>
                          </div>
                        </div>

                        {/* Criterion Specific Note */}
                        <Input
                          placeholder="Optional criterion remarks..."
                          value={notes[c.id] || ''}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          className="h-8 text-2xs text-muted-foreground bg-muted/20"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Qualitative Feedback Textarea */}
                <div className="space-y-1.5 pt-2 border-t border-border/40">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Overall Judge Feedback & Qualitative Remarks</span>
                    <span className="text-2xs font-normal text-muted-foreground">Optional</span>
                  </label>
                  <Textarea
                    placeholder="Provide constructive feedback, strengths, architectural highlights, and areas of improvement..."
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    className="text-xs resize-none"
                  />
                </div>

                {/* Submit Evaluation Action */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full gap-2 text-sm font-semibold shadow-xs"
                >
                  <Save className="h-4 w-4" />
                  {isSubmitting
                    ? 'Recording Evaluation...'
                    : status === 'completed'
                      ? 'Update Evaluation Scores'
                      : 'Submit & Complete Evaluation'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Release Claim Confirmation Dialog */}
      <Dialog open={isReleaseDialogOpen} onOpenChange={setIsReleaseDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <Unlock className="h-5 w-5" />
              Release Evaluation Claim?
            </DialogTitle>
            <DialogDescription>
              Releasing this project will remove your lock and return the submission to the
              available pool. Any other assigned judge will be able to claim and review it.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsReleaseDialogOpen(false)}
              disabled={isReleasing}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleReleaseClaim}
              disabled={isReleasing}
              className="gap-2"
            >
              {isReleasing ? 'Releasing...' : 'Confirm Release'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
