'use client';

import React, { useState, useTransition } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Alert,
} from '@competition/ui';
import { removeMemberAction } from '../../lib/actions/team';
import { UserMinus, Loader2, AlertCircle, AlertTriangle } from 'lucide-react';

interface RemoveMemberDialogProps {
  memberId: string | null;
  memberName: string | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RemoveMemberDialog({
  memberId,
  memberName,
  isOpen,
  onOpenChange,
}: RemoveMemberDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!memberId || !memberName) return null;

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await removeMemberAction(memberId);
      if (result.success) {
        setError(null);
        onOpenChange(false);
      } else {
        setError(result.error || 'Failed to remove member.');
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive mb-1">
            <AlertTriangle className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Remove Team Member</span>
          </div>
          <DialogTitle className="text-xl font-bold">Confirm Member Removal</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            Are you sure you want to remove <span className="font-semibold text-foreground">{memberName}</span> from your team roster? This will free up one slot on your team.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="flex items-start gap-2 py-2 text-xs">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </Alert>
        )}

        <DialogFooter className="pt-2 flex flex-col sm:flex-row gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending}
            className="font-semibold gap-1.5"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Removing...</span>
              </>
            ) : (
              <>
                <UserMinus className="h-4 w-4" />
                <span>Remove Member</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
