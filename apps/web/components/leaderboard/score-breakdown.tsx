'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@competition/ui';
import { Trophy, Award, CheckCircle2 } from 'lucide-react';

export interface ScoreBreakdownCriteria {
  id: string;
  name: string;
  weight: number;
  maxScore?: number;
  max_score?: number;
  description?: string | null;
}

interface ScoreBreakdownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamName: string;
  totalScore: number;
  criteria: ScoreBreakdownCriteria[];
  criteriaScores: Record<string, number>;
}

export function ScoreBreakdownDialog({
  open,
  onOpenChange,
  teamName,
  totalScore,
  criteria,
  criteriaScores,
}: ScoreBreakdownDialogProps) {
  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-primary/10 text-primary">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">{teamName}</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Official Multi-Criteria Evaluation Breakdown
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Aggregate Summary */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border">
            <span className="text-sm font-medium text-muted-foreground">Final Weighted Score</span>
            <span className="text-xl font-extrabold text-primary font-mono">
              {totalScore.toFixed(2)} pts
            </span>
          </div>

          {/* Criteria Breakdown List */}
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {criteria.length === 0 ? (
              <p className="text-center py-4 text-xs text-muted-foreground">
                No evaluation criteria configured.
              </p>
            ) : (
              criteria.map((c) => {
                const maxVal = c.maxScore ?? c.max_score ?? 100;
                const rawScore = criteriaScores[c.id];
                const isScored = rawScore !== undefined && rawScore !== null;
                const percentage = isScored ? Math.min(100, (rawScore / maxVal) * 100) : 0;
                const weightRatio = totalWeight > 0 ? (c.weight / totalWeight) * 100 : 0;

                return (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg border bg-card text-card-foreground space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Award className="h-3.5 w-3.5 text-muted-foreground" />
                          <h4 className="text-xs font-semibold">{c.name}</h4>
                        </div>
                        {c.description && (
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                            {c.description}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        {isScored ? (
                          <span className="text-xs font-bold font-mono text-foreground">
                            {rawScore} / {maxVal}
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted-foreground italic">
                            Pending
                          </span>
                        )}
                        <p className="text-[10px] text-muted-foreground">
                          Weight: {c.weight}x ({weightRatio.toFixed(0)}%)
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-primary h-full transition-all duration-300 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-2 border-t">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Scores calculated using normalized weighted sum formula across all active criteria.</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
