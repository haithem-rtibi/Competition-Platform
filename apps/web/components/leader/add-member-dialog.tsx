'use client';

import React, { useState, useTransition } from 'react';
import {
  Button,
  Input,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Alert,
} from '@competition/ui';
import { addMemberAction, type TeamMemberActionState } from '../../lib/actions/team';
import { UserPlus, Loader2, AlertCircle, ShieldAlert } from 'lucide-react';

interface AddMemberDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  maxMembers: number;
  currentCount: number;
}

export function AddMemberDialog({
  isOpen,
  onOpenChange,
  maxMembers,
  currentCount,
}: AddMemberDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<TeamMemberActionState | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await addMemberAction(null, formData);
      setState(result);

      if (result.success) {
        form.reset();
        onOpenChange(false);
      }
    });
  };

  const isFull = currentCount >= maxMembers;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary mb-1">
            <UserPlus className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Roster Management</span>
          </div>
          <DialogTitle className="text-xl font-bold">Add Team Member</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            Register a new teammate to your roster. Team members are recorded in the competition database and do not require user accounts or passwords.
          </DialogDescription>
        </DialogHeader>

        {isFull ? (
          <div className="py-6 text-center space-y-2">
            <ShieldAlert className="h-10 w-10 text-destructive mx-auto" />
            <h4 className="font-semibold text-base text-foreground">Team Capacity Reached</h4>
            <p className="text-xs text-muted-foreground">
              Your team has reached the maximum limit of {maxMembers} members. You must remove an existing member before adding a new one.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {state?.error && (
              <Alert variant="destructive" className="flex items-start gap-2 py-2 text-xs">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{state.error}</span>
              </Alert>
            )}

            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Full Name <span className="text-destructive">*</span>
              </label>
              <Input
                id="fullName"
                name="fullName"
                placeholder="e.g. Alan Turing"
                required
                disabled={isPending}
              />
              {state?.fieldErrors?.fullName && (
                <p className="text-xs text-destructive">{state.fieldErrors.fullName[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Email Address (Optional)
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="teammate@example.com"
                disabled={isPending}
              />
              {state?.fieldErrors?.email && (
                <p className="text-xs text-destructive">{state.fieldErrors.email[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="roleTitle" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Role / Specialization (Optional)
              </label>
              <Input
                id="roleTitle"
                name="roleTitle"
                placeholder="e.g. Frontend Developer, Designer, AI Specialist"
                disabled={isPending}
              />
              {state?.fieldErrors?.roleTitle && (
                <p className="text-xs text-destructive">{state.fieldErrors.roleTitle[0]}</p>
              )}
            </div>

            <div className="p-3 bg-muted/40 rounded-lg text-[11px] text-muted-foreground leading-relaxed border">
              <span className="font-semibold text-foreground">Note:</span> Only the team leader requires login access to upload submissions. Teammates are included on the public roster and certificates.
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending} className="font-semibold">
                {isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Adding...</span>
                  </span>
                ) : (
                  <span>Add Member</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
