'use client';

import React, { useState, useTransition, useMemo } from 'react';
import {
  Input,
  Button,
  Badge,
  Textarea,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Alert,
  AlertDescription,
} from '@competition/ui';
import { submitScoreAction } from '../../lib/actions/scoring';
import {
  Search,
  CheckCircle2,
  Clock,
  Edit2,
  AlertCircle,
  Award,
  Filter,
} from 'lucide-react';

export interface MatrixTeam {
  id: string;
  name: string;
}

export interface MatrixCriterion {
  id: string;
  name: string;
  weight: number;
  max_score: number;
  description?: string | null;
}

export interface MatrixScore {
  team_id: string;
  criteria_id: string;
  score: number;
  notes?: string | null;
  judge_id: string;
}

interface ScoringMatrixProps {
  teams: MatrixTeam[];
  criteria: MatrixCriterion[];
  existingScores: MatrixScore[];
  currentUserId: string;
}

export function ScoringMatrix({
  teams,
  criteria,
  existingScores,
  currentUserId,
}: ScoringMatrixProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);
  const [activeCell, setActiveCell] = useState<{
    team: MatrixTeam;
    criterion: MatrixCriterion;
    currentScore?: number;
    currentNotes?: string | null;
  } | null>(null);

  const [scoreInput, setScoreInput] = useState<string>('');
  const [notesInput, setNotesInput] = useState<string>('');
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Score lookup map: `${team_id}:${criteria_id}:${judge_id}`
  const scoreMap = useMemo(() => {
    const map = new Map<string, { score: number; notes?: string | null }>();
    for (const s of existingScores) {
      if (s.judge_id === currentUserId) {
        map.set(`${s.team_id}:${s.criteria_id}`, {
          score: s.score,
          notes: s.notes,
        });
      }
    }
    return map;
  }, [existingScores, currentUserId]);

  // Overall statistics
  const totalCells = teams.length * criteria.length;
  const scoredCount = useMemo(() => {
    let count = 0;
    for (const t of teams) {
      for (const c of criteria) {
        if (scoreMap.has(`${t.id}:${c.id}`)) {
          count++;
        }
      }
    }
    return count;
  }, [teams, criteria, scoreMap]);

  const progressPercentage = totalCells > 0 ? Math.round((scoredCount / totalCells) * 100) : 0;

  // Filtered teams
  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      const matchSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchSearch) return false;

      if (onlyPending) {
        // Must have at least one un-scored criterion
        const hasUnscored = criteria.some((c) => !scoreMap.has(`${t.id}:${c.id}`));
        return hasUnscored;
      }

      return true;
    });
  }, [teams, criteria, scoreMap, searchTerm, onlyPending]);

  const handleOpenScoreDialog = (team: MatrixTeam, criterion: MatrixCriterion) => {
    const existing = scoreMap.get(`${team.id}:${criterion.id}`);
    setActiveCell({
      team,
      criterion,
      currentScore: existing?.score,
      currentNotes: existing?.notes,
    });
    setScoreInput(existing?.score !== undefined ? String(existing.score) : '');
    setNotesInput(existing?.notes || '');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSaveScore = () => {
    if (!activeCell) return;

    const val = parseFloat(scoreInput);
    if (isNaN(val)) {
      setErrorMsg('Please enter a valid numeric score.');
      return;
    }

    if (val < 0 || val > activeCell.criterion.max_score) {
      setErrorMsg(`Score must be between 0 and ${activeCell.criterion.max_score}.`);
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await submitScoreAction(
        activeCell.team.id,
        activeCell.criterion.id,
        val,
        notesInput
      );

      if (!res.success) {
        setErrorMsg(res.error || 'Failed to submit score.');
      } else {
        setSuccessMsg(res.message || 'Score saved successfully!');
        // Update local state briefly before closing
        setTimeout(() => {
          setActiveCell(null);
          setSuccessMsg(null);
        }, 600);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Progress & Quick Stats Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border bg-card shadow-xs space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Evaluation Progress
          </p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-primary">
              {progressPercentage}%
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              {scoredCount} / {totalCells} criteria evaluated
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2 mt-2 overflow-hidden">
            <div
              className="bg-primary h-full transition-all duration-300 rounded-full"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-xs space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Teams to Evaluate
          </p>
          <span className="text-2xl font-bold font-mono text-foreground">
            {teams.length}
          </span>
          <p className="text-[11px] text-muted-foreground">
            Confirmed competing teams
          </p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-xs space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Active Criteria
          </p>
          <span className="text-2xl font-bold font-mono text-foreground">
            {criteria.length}
          </span>
          <p className="text-[11px] text-muted-foreground">
            Weighted evaluation dimensions
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search teams by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant={onlyPending ? 'default' : 'outline'}
            size="sm"
            onClick={() => setOnlyPending(!onlyPending)}
            className="h-9 text-xs gap-1.5"
          >
            <Filter className="h-3.5 w-3.5" />
            <span>{onlyPending ? 'Showing Pending Only' : 'Filter Pending'}</span>
          </Button>
        </div>
      </div>

      {/* Evaluation Matrix Table */}
      {criteria.length === 0 ? (
        <div className="p-8 text-center border rounded-xl bg-card">
          <Award className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <h4 className="font-semibold text-sm">No Evaluation Criteria Configured</h4>
          <p className="text-xs text-muted-foreground mt-1">
            Create criteria in the Criteria settings to start scoring teams.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-x-auto shadow-xs">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-56 sticky left-0 bg-card z-10 text-xs font-bold uppercase tracking-wider shadow-xs">
                  Team Name
                </TableHead>
                {criteria.map((c) => (
                  <TableHead
                    key={c.id}
                    className="text-center min-w-[130px] text-xs font-bold uppercase tracking-wider"
                  >
                    <div>{c.name}</div>
                    <div className="text-[10px] text-muted-foreground font-normal lowercase">
                      max {c.max_score} • {c.weight}x
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTeams.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={criteria.length + 1}
                    className="text-center py-8 text-xs text-muted-foreground"
                  >
                    No teams found matching current filters.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTeams.map((team) => (
                  <TableRow key={team.id} className="hover:bg-muted/30">
                    {/* Team Name Column */}
                    <TableCell className="font-semibold text-sm sticky left-0 bg-card z-10 border-r shadow-xs">
                      <span className="truncate max-w-[200px] block" title={team.name}>
                        {team.name}
                      </span>
                    </TableCell>

                    {/* Criteria Columns */}
                    {criteria.map((criterion) => {
                      const scored = scoreMap.get(`${team.id}:${criterion.id}`);
                      const hasScore = scored !== undefined;

                      return (
                        <TableCell key={criterion.id} className="text-center p-2">
                          <button
                            type="button"
                            onClick={() => handleOpenScoreDialog(team, criterion)}
                            className={`w-full py-2 px-3 rounded-lg border transition-all text-xs font-mono flex items-center justify-center gap-1.5 cursor-pointer ${
                              hasScore
                                ? 'bg-primary/10 border-primary/30 text-primary font-bold hover:bg-primary/20'
                                : 'bg-muted/30 border-dashed border-border text-muted-foreground hover:bg-muted/60'
                            }`}
                          >
                            {hasScore ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                <span>{scored.score}</span>
                              </>
                            ) : (
                              <>
                                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="text-[11px] font-sans">Score</span>
                              </>
                            )}
                          </button>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Scoring Dialog */}
      {activeCell && (
        <Dialog open={!!activeCell} onOpenChange={(open) => !open && setActiveCell(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Edit2 className="h-4 w-4 text-primary" />
                <span>Evaluate: {activeCell.team.name}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Criterion: <strong className="text-foreground">{activeCell.criterion.name}</strong> (Weight: {activeCell.criterion.weight}x, Max: {activeCell.criterion.max_score} pts)
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {errorMsg && (
                <Alert variant="destructive" className="py-2">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
                </Alert>
              )}

              {successMsg && (
                <Alert className="py-2 border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription className="text-xs">{successMsg}</AlertDescription>
                </Alert>
              )}

              {activeCell.criterion.description && (
                <div className="p-2.5 rounded-lg bg-muted/40 text-xs text-muted-foreground">
                  {activeCell.criterion.description}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Score (0 to {activeCell.criterion.max_score})
                </label>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  max={activeCell.criterion.max_score}
                  value={scoreInput}
                  onChange={(e) => setScoreInput(e.target.value)}
                  placeholder={`e.g. ${Math.round(activeCell.criterion.max_score * 0.8)}`}
                  className="font-mono"
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Qualitative Notes & Feedback (Optional)
                </label>
                <Textarea
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Provide qualitative justification or feedback for the team..."
                  rows={3}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveCell(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveScore}
                disabled={isPending}
                className="gap-1.5"
              >
                {isPending ? 'Saving...' : 'Save Evaluation'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
