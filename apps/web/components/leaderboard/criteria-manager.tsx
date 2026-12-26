'use client';

import React, { useState, useTransition } from 'react';
import {
  Button,
  Input,
  Textarea,
  Badge,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Alert,
  AlertDescription,
} from '@competition/ui';
import {
  Plus,
  Edit2,
  Trash2,
  Award,
  AlertCircle,
  CheckCircle2,
  Sliders,
  Scale,
} from 'lucide-react';
import {
  upsertCriteriaAction,
  deleteCriteriaAction,
} from '../../lib/actions/scoring';

export interface CriterionItem {
  id: string;
  name: string;
  description: string | null;
  weight: number;
  max_score: number;
  display_order: number;
}

interface CriteriaManagerProps {
  initialCriteria: CriterionItem[];
  competitionId: string;
}

export function CriteriaManager({
  initialCriteria,
}: CriteriaManagerProps) {
  const [editingCriterion, setEditingCriterion] = useState<CriterionItem | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [weight, setWeight] = useState('1.0');
  const [maxScore, setMaxScore] = useState('100');
  const [displayOrder, setDisplayOrder] = useState('0');

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const totalWeight = initialCriteria.reduce((sum, c) => sum + c.weight, 0);

  const handleOpenAddDialog = () => {
    setEditingCriterion(null);
    setName('');
    setDescription('');
    setWeight('1.0');
    setMaxScore('100');
    setDisplayOrder(String(initialCriteria.length + 1));
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsDialogOpen(true);
  };

  const handleOpenEditDialog = (crit: CriterionItem) => {
    setEditingCriterion(crit);
    setName(crit.name);
    setDescription(crit.description || '');
    setWeight(String(crit.weight));
    setMaxScore(String(crit.max_score));
    setDisplayOrder(String(crit.display_order));
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsDialogOpen(true);
  };

  const handleSaveCriteria = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Criterion name is required.');
      return;
    }

    const weightNum = parseFloat(weight);
    if (isNaN(weightNum) || weightNum <= 0) {
      setErrorMsg('Weight multiplier must be greater than 0.');
      return;
    }

    const maxScoreNum = parseFloat(maxScore);
    if (isNaN(maxScoreNum) || maxScoreNum <= 0) {
      setErrorMsg('Maximum score must be greater than 0.');
      return;
    }

    const orderNum = parseInt(displayOrder, 10) || 0;

    setErrorMsg(null);
    startTransition(async () => {
      const res = await upsertCriteriaAction({
        id: editingCriterion?.id,
        name: trimmedName,
        description,
        weight: weightNum,
        max_score: maxScoreNum,
        display_order: orderNum,
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Failed to save criterion.');
      } else {
        setSuccessMsg(res.message || 'Criterion saved successfully.');
        setTimeout(() => {
          setIsDialogOpen(false);
          setSuccessMsg(null);
        }, 500);
      }
    });
  };

  const handleDeleteCriteria = (id: string) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await deleteCriteriaAction(id);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to delete criterion.');
      } else {
        setDeleteConfirmId(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border bg-card shadow-xs space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Total Criteria
          </p>
          <span className="text-2xl font-bold font-mono text-primary">
            {initialCriteria.length}
          </span>
          <p className="text-[11px] text-muted-foreground">
            Configured evaluation dimensions
          </p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-xs space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Aggregate Weight Sum
          </p>
          <span className="text-2xl font-bold font-mono text-foreground">
            {totalWeight.toFixed(2)}x
          </span>
          <p className="text-[11px] text-muted-foreground">
            Total multiplier mass for normalization
          </p>
        </div>

        <div className="p-4 rounded-xl border bg-card shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Criteria Action
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Add a dimension to the evaluation matrix
            </p>
          </div>
          <Button
            size="sm"
            onClick={handleOpenAddDialog}
            className="w-full gap-1.5 text-xs mt-2"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Criterion</span>
          </Button>
        </div>
      </div>

      {errorMsg && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
        </Alert>
      )}

      {/* Criteria List */}
      <div className="space-y-3">
        {initialCriteria.length === 0 ? (
          <div className="p-12 text-center rounded-xl border border-dashed bg-card space-y-3">
            <Award className="h-10 w-10 text-muted-foreground mx-auto" />
            <div>
              <h3 className="font-semibold text-base text-foreground">
                No Evaluation Criteria Created
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                Define dimensions such as "Technical Excellence", "Innovation", or "Presentation" with weights and maximum scores.
              </p>
            </div>
            <Button size="sm" onClick={handleOpenAddDialog} className="gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Criterion</span>
            </Button>
          </div>
        ) : (
          initialCriteria.map((crit) => {
            const weightPercent =
              totalWeight > 0 ? ((crit.weight / totalWeight) * 100).toFixed(0) : '0';

            return (
              <div
                key={crit.id}
                className="p-4 rounded-xl border bg-card hover:bg-card/80 transition-colors shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">
                      {crit.name}
                    </span>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      Order: {crit.display_order}
                    </Badge>
                  </div>
                  {crit.description && (
                    <p className="text-xs text-muted-foreground max-w-xl">
                      {crit.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                  <div className="text-right">
                    <div className="flex items-center gap-1.5 justify-end">
                      <Scale className="h-3.5 w-3.5 text-primary" />
                      <span className="font-mono text-xs font-bold text-foreground">
                        {crit.weight}x Weight ({weightPercent}%)
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      Max: {crit.max_score} pts
                    </span>
                  </div>

                  <div className="flex items-center gap-1 border-l pl-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEditDialog(crit)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      title="Edit Criterion"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteConfirmId(crit.id)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      title="Delete Criterion"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Sliders className="h-4 w-4 text-primary" />
              <span>{editingCriterion ? 'Edit Criterion' : 'Create Criterion'}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Define the name, evaluation weight, and maximum score for this dimension.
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

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Criterion Name *
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Technical Excellence"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Description / Scoring Guide (Optional)
              </label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief guidelines on how judges should assess this dimension..."
                rows={2}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Weight (Multiplier) *
                </label>
                <Input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="1.0"
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Max Score *
                </label>
                <Input
                  type="number"
                  step="1"
                  min="1"
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
                  placeholder="100"
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Order
                </label>
                <Input
                  type="number"
                  step="1"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  placeholder="0"
                  className="font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveCriteria}
              disabled={isPending}
            >
              {isPending ? 'Saving...' : editingCriterion ? 'Update Criterion' : 'Create Criterion'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <Dialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
                <Trash2 className="h-4 w-4" />
                <span>Confirm Deletion</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Are you sure you want to delete this criterion? Any recorded team scores for this criterion will also be permanently removed.
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteConfirmId(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDeleteCriteria(deleteConfirmId)}
                disabled={isPending}
              >
                {isPending ? 'Deleting...' : 'Delete Permanently'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
