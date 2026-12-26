'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Badge,
  Alert,
  AlertDescription,
} from '@competition/ui';
import {
  Gavel,
  Lock,
  Unlock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  Filter,
  AlertTriangle,
  FileText,
  Layers,
  ArrowRight,
  EyeOff,
} from 'lucide-react';
import { claimSubmissionAction, releaseSubmissionAction } from '../../lib/actions/judge';
import type { ReviewMode } from '@competition/core';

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

export interface ProjectQueueItem {
  teamId: string;
  displayName: string;
  rawTeamName: string;
  githubUrl: string;
  documentationPath: string;
  submittedAt: string;
  myAssignment: {
    status: 'claimed' | 'completed' | 'released';
    expiresAt: string | null;
    claimedAt: string;
  } | null;
  completedReviewsCount: number;
  activeClaimsCount: number;
  isLockedByOther: boolean;
  canClaim: boolean;
  myTotalScore: number | null;
}

interface JudgeQueueViewProps {
  projects: ProjectQueueItem[];
  reviewMode: ReviewMode;
  requiredReviewsPerTeam: number;
  blindReviewing: boolean;
  allowJudgeClaiming: boolean;
}

export function JudgeQueueView({
  projects,
  reviewMode,
  requiredReviewsPerTeam,
  blindReviewing,
  allowJudgeClaiming,
}: JudgeQueueViewProps) {
  const [filterTab, setFilterTab] = useState<'all' | 'claims' | 'available' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [pendingTeamId, setPendingTeamId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleClaim = (teamId: string) => {
    setFeedback(null);
    setPendingTeamId(teamId);

    startTransition(async () => {
      const res = await claimSubmissionAction(teamId);
      setPendingTeamId(null);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message || 'Project claimed successfully!' });
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to claim project.' });
      }
    });
  };

  const handleRelease = (teamId: string) => {
    setFeedback(null);
    setPendingTeamId(teamId);

    startTransition(async () => {
      const res = await releaseSubmissionAction(teamId);
      setPendingTeamId(null);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message || 'Claim released.' });
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to release claim.' });
      }
    });
  };

  // Filter projects
  const filteredProjects = projects.filter((p) => {
    // Tab filter
    if (filterTab === 'claims') {
      if (p.myAssignment?.status !== 'claimed') return false;
    } else if (filterTab === 'available') {
      if (!p.canClaim || p.myAssignment?.status === 'completed') return false;
    } else if (filterTab === 'completed') {
      if (p.myAssignment?.status !== 'completed') return false;
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.displayName.toLowerCase().includes(q) ||
        p.rawTeamName.toLowerCase().includes(q) ||
        p.githubUrl.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const myClaimsCount = projects.filter((p) => p.myAssignment?.status === 'claimed').length;
  const myCompletedCount = projects.filter((p) => p.myAssignment?.status === 'completed').length;
  const availableCount = projects.filter(
    (p) => p.canClaim && p.myAssignment?.status !== 'completed' && p.myAssignment?.status !== 'claimed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Feedback banner */}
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

      {/* Review Paradigm Info Banner */}
      <div className="p-4 rounded-xl border border-border/60 bg-muted/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
            <Gavel className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              Active Evaluation Mode:{' '}
              <span className="text-primary font-bold">
                {reviewMode === 'quota_consensus'
                  ? `Consensus Quota (${requiredReviewsPerTeam} Reviews / Team)`
                  : reviewMode === 'exclusive_claim'
                    ? 'Exclusive Claim & Lock'
                    : 'Open Review'}
              </span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {reviewMode === 'quota_consensus'
                ? `Each team must be scored by ${requiredReviewsPerTeam} distinct reviewers. Final score will be the calculated average.`
                : reviewMode === 'exclusive_claim'
                  ? 'Projects are exclusively locked by one judge. Once claimed, other judges cannot grade it.'
                  : 'Open grading enabled. You can evaluate any submission freely.'}
            </p>
          </div>
        </div>

        {blindReviewing && (
          <Badge variant="outline" className="h-fit border-amber-500/30 text-amber-600 dark:text-amber-400 gap-1.5 shrink-0">
            <EyeOff className="h-3.5 w-3.5" />
            Blind Review Active
          </Badge>
        )}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-muted/60 rounded-xl border border-border/40 w-fit">
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filterTab === 'all'
                ? 'bg-card text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            All Submissions ({projects.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('claims')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              filterTab === 'claims'
                ? 'bg-card text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            My Claims
            {myClaimsCount > 0 && (
              <Badge className="bg-amber-500 text-amber-950 text-2xs py-0 px-1.5 h-4">
                {myClaimsCount}
              </Badge>
            )}
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('available')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filterTab === 'available'
                ? 'bg-card text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Available ({availableCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('completed')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filterTab === 'completed'
                ? 'bg-card text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Completed ({myCompletedCount})
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Projects Grid / List */}
      {filteredProjects.length === 0 ? (
        <Card className="border-border/60 py-16 text-center">
          <CardContent>
            <Gavel className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-foreground">No Submissions Found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              {filterTab === 'claims'
                ? 'You have no active claimed projects. Switch to Available Submissions to claim one.'
                : filterTab === 'completed'
                  ? 'You have not completed any project evaluations yet.'
                  : 'No projects match your current search and filter criteria.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const isClaimedByMe = project.myAssignment?.status === 'claimed';
            const isCompletedByMe = project.myAssignment?.status === 'completed';
            const isBeingProcessed = isPending && pendingTeamId === project.teamId;

            // Compute lock expiration status
            let lockExpiresInMinutes: number | null = null;
            if (isClaimedByMe && project.myAssignment?.expiresAt) {
              const diffMs = new Date(project.myAssignment.expiresAt).getTime() - Date.now();
              lockExpiresInMinutes = Math.max(0, Math.ceil(diffMs / 60000));
            }

            return (
              <Card
                key={project.teamId}
                className={`flex flex-col justify-between border transition-all duration-200 ${
                  isClaimedByMe
                    ? 'border-amber-500/60 ring-2 ring-amber-500/10 bg-amber-500/5'
                    : isCompletedByMe
                      ? 'border-emerald-500/50 bg-emerald-500/5'
                      : 'border-border/60 hover:border-border hover:shadow-xs'
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base font-bold text-foreground line-clamp-1">
                        {project.displayName}
                      </CardTitle>
                      <CardDescription className="text-2xs mt-0.5">
                        Submitted {new Date(project.submittedAt).toLocaleDateString()}
                      </CardDescription>
                    </div>

                    {/* Status Badge */}
                    {isClaimedByMe ? (
                      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-2xs gap-1 shrink-0">
                        <Clock className="h-3 w-3" />
                        Claimed ({lockExpiresInMinutes}m left)
                      </Badge>
                    ) : isCompletedByMe ? (
                      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-2xs gap-1 shrink-0">
                        <CheckCircle2 className="h-3 w-3" />
                        Scored {project.myTotalScore !== null ? `(${project.myTotalScore.toFixed(1)} pts)` : ''}
                      </Badge>
                    ) : project.isLockedByOther ? (
                      <Badge variant="secondary" className="text-2xs gap-1 shrink-0 text-muted-foreground">
                        <Lock className="h-3 w-3" />
                        Locked
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-2xs border-primary/30 text-primary gap-1 shrink-0">
                        Available
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pb-4 flex-1">
                  {/* Quota Progress / Review status */}
                  <div className="p-2.5 rounded-lg bg-muted/40 border border-border/40 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-2xs">
                      <span className="text-muted-foreground">Evaluation Progress</span>
                      <span className="font-semibold text-foreground">
                        {project.completedReviewsCount} / {requiredReviewsPerTeam} completed
                      </span>
                    </div>
                    {reviewMode === 'quota_consensus' && (
                      <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-primary h-full transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              (project.completedReviewsCount / requiredReviewsPerTeam) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    )}
                    {project.activeClaimsCount > 0 && !isClaimedByMe && (
                      <p className="text-2xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Currently in review by another evaluator
                      </p>
                    )}
                  </div>

                  {/* Deliverables snippet */}
                  <div className="flex items-center gap-2 text-xs">
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors font-mono text-2xs truncate"
                    >
                      <GithubIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{project.githubUrl.replace('https://github.com/', '')}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </CardContent>

                {/* Card Actions Footer */}
                <div className="p-4 pt-0 border-t border-border/40 mt-auto flex items-center gap-2">
                  {isClaimedByMe ? (
                    <>
                      <Link href={`/judge/evaluate/${project.teamId}`} className="flex-1">
                        <Button className="w-full gap-1.5 text-xs bg-amber-600 hover:bg-amber-700 text-white">
                          <Gavel className="h-3.5 w-3.5" />
                          Evaluate Now
                          <ArrowRight className="h-3.5 w-3.5 ml-auto" />
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRelease(project.teamId)}
                        disabled={isBeingProcessed}
                        className="text-xs text-muted-foreground hover:text-destructive shrink-0"
                        title="Release this claim back to the pool"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  ) : isCompletedByMe ? (
                    <Link href={`/judge/evaluate/${project.teamId}`} className="w-full">
                      <Button variant="outline" className="w-full gap-1.5 text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        Review / Update Scores
                      </Button>
                    </Link>
                  ) : project.canClaim ? (
                    reviewMode === 'open_review' ? (
                      <Link href={`/judge/evaluate/${project.teamId}`} className="w-full">
                        <Button className="w-full gap-1.5 text-xs">
                          <Gavel className="h-3.5 w-3.5" />
                          Start Evaluation
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        onClick={() => handleClaim(project.teamId)}
                        disabled={isBeingProcessed || !allowJudgeClaiming}
                        className="w-full gap-1.5 text-xs"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {isBeingProcessed ? 'Locking Project...' : 'Claim for Evaluation'}
                      </Button>
                    )
                  ) : (
                    <Button disabled variant="outline" className="w-full text-xs text-muted-foreground">
                      Locked / Quota Filled
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
