'use client';

import React, { useState, useTransition, useEffect } from 'react';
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
import { updateMemberAction, type TeamMemberActionState } from '../../lib/actions/team';
import { UserCheck, Loader2, AlertCircle } from 'lucide-react';

export interface EditableMember {
  id: string;
  fullName: string;
  email: string | null;
  roleTitle: string | null;
}

interface EditMemberDialogProps {
  member: EditableMember | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditMemberDialog({
  member,
  isOpen,
  onOpenChange,
}: EditMemberDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<TeamMemberActionState | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('');

  useEffect(() => {
    if (member) {
      setFullName(member.fullName);
      setEmail(member.email || '');
      setRoleTitle(member.roleTitle || '');
      setState(null);
    }
  }, [member]);

  if (!member) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData();
    formData.set('memberId', member.id);
    formData.set('fullName', fullName);
    formData.set('email', email);
    formData.set('roleTitle', roleTitle);

    startTransition(async () => {
      const result = await updateMemberAction(null, formData);
      setState(result);

      if (result.success) {
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary mb-1">
            <UserCheck className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Roster Management</span>
          </div>
          <DialogTitle className="text-xl font-bold">Edit Member Details</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Update contact information or team role assignment for this member.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {state?.error && (
            <Alert variant="destructive" className="flex items-start gap-2 py-2 text-xs">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{state.error}</span>
            </Alert>
          )}

          <div className="space-y-1.5">
            <label htmlFor="editFullName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Full Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="editFullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={isPending}
            />
            {state?.fieldErrors?.fullName && (
              <p className="text-xs text-destructive">{state.fieldErrors.fullName[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="editEmail" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Email Address
            </label>
            <Input
              id="editEmail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isPending}
            />
            {state?.fieldErrors?.email && (
              <p className="text-xs text-destructive">{state.fieldErrors.email[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="editRoleTitle" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Role / Specialization
            </label>
            <Input
              id="editRoleTitle"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              disabled={isPending}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="font-semibold">
              {isPending ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </span>
              ) : (
                <span>Save Changes</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
