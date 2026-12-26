'use client';

import React, { useState, useTransition } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Badge,
} from '@competition/ui';
import { ArrowRightLeft, Loader2, AlertCircle, Users } from 'lucide-react';

export interface AvailableTeamOption {
  id: string;
  name: string;
  memberCount: number;
  maxMembers: number;
}

interface MoveMemberDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: {
    id: string;
    fullName: string;
    currentTeamId: string;
    currentTeamName: string;
  };
  teams: AvailableTeamOption[];
  onMove: (memberId: string, sourceTeamId: string, destTeamId: string) => Promise<{ success: boolean; error?: string }>;
}

export function MoveMemberDialog({
  isOpen,
  onClose,
  member,
  teams,
  onMove,
}: MoveMemberDialogProps) {
  const [targetTeamId, setTargetTeamId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Filter out the member's current team
  const availableTeams = teams.filter((t) => t.id !== member.currentTeamId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetTeamId) {
      setError('Please select a target team.');
      return;
    }

    const dest = availableTeams.find((t) => t.id === targetTeamId);
    if (dest && dest.memberCount >= dest.maxMembers) {
      setError(`Cannot move to "${dest.name}": Team is already full (${dest.memberCount}/${dest.maxMembers}).`);
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await onMove(member.id, member.currentTeamId, targetTeamId);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || 'Failed to move team member.');
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary text-xs font-semibold uppercase tracking-wider">
            <ArrowRightLeft className="h-4 w-4" />
            <span>Accessible Roster Transfer</span>
          </div>
          <DialogTitle>Move Team Member</DialogTitle>
          <DialogDescription>
            Transfer <span className="font-semibold text-foreground">{member.fullName}</span> from{' '}
            <span className="font-semibold text-foreground">{member.currentTeamName}</span> to another team.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="targetTeam" className="text-xs font-medium text-foreground">
              Select Destination Team <span className="text-destructive">*</span>
            </label>
            <select
              id="targetTeam"
              value={targetTeamId}
              onChange={(e) => {
                setTargetTeamId(e.target.value);
                setError(null);
              }}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">-- Choose target team --</option>
              {availableTeams.map((t) => {
                const isFull = t.memberCount >= t.maxMembers;
                return (
                  <option
                    key={t.id}
                    value={t.id}
                    disabled={isFull}
                  >
                    {t.name} ({t.memberCount}/{t.maxMembers} members) {isFull ? '— FULL' : ''}
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
              <Users className="h-3 w-3" />
              <span>Teams at maximum capacity are disabled and cannot receive transfers.</span>
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!targetTeamId || isPending}
              className="gap-2"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Move Member</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
