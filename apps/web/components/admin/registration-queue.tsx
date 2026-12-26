'use client';

import React, { useState, useTransition } from 'react';
import {
  confirmTeamAction,
  rejectTeamAction,
  reopenTeamAction,
  updateLeaderPasswordAction,
  adminCreateTeamAndLeaderAction,
} from '../../lib/actions/admin';
import { FormattedDate } from '../common/client-date';
import {
  Button,
  Badge,
  Alert,
  Card,
  Input,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@competition/ui';
import {
  CheckCircle,
  XCircle,
  RotateCcw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Key,
  UserPlus,
  Eye,
  EyeOff,
  Sparkles,
  Shield,
} from 'lucide-react';

export interface QueueTeamItem {
  id: string;
  name: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'disabled';
  createdAt: string;
  leaderId?: string;
  leaderName: string;
  leaderEmail: string;
}

interface RegistrationQueueProps {
  initialTeams: QueueTeamItem[];
  competitionId?: string;
}

export function RegistrationQueue({ initialTeams }: RegistrationQueueProps) {
  const [teams, setTeams] = useState<QueueTeamItem[]>(initialTeams);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'rejected'>('all');
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Password Reset Modal State
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [selectedLeaderTeam, setSelectedLeaderTeam] = useState<QueueTeamItem | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Create Team & Leader Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    teamName: '',
    fullName: '',
    email: '',
    password: '',
    status: 'confirmed' as 'confirmed' | 'pending',
  });
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const filtered = teams.filter((t) => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  const handleConfirm = (teamId: string) => {
    startTransition(async () => {
      const res = await confirmTeamAction(teamId);
      if (res.success) {
        setTeams((prev) =>
          prev.map((t) => (t.id === teamId ? { ...t, status: 'confirmed' } : t))
        );
        setNotification({
          type: 'success',
          message: res.message || 'Team confirmed and leader verified successfully.',
        });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to confirm team.' });
      }
    });
  };

  const handleReject = (teamId: string) => {
    if (!confirm('Are you sure you want to reject this team registration?')) return;
    startTransition(async () => {
      const res = await rejectTeamAction(teamId);
      if (res.success) {
        setTeams((prev) =>
          prev.map((t) => (t.id === teamId ? { ...t, status: 'rejected' } : t))
        );
        setNotification({ type: 'success', message: res.message || 'Team rejected.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to reject team.' });
      }
    });
  };

  const handleReopen = (teamId: string) => {
    startTransition(async () => {
      const res = await reopenTeamAction(teamId);
      if (res.success) {
        setTeams((prev) =>
          prev.map((t) => (t.id === teamId ? { ...t, status: 'pending' } : t))
        );
        setNotification({ type: 'success', message: res.message || 'Team reopened.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to reopen team.' });
      }
    });
  };

  // Open Password Modal
  const handleOpenPasswordModal = (item: QueueTeamItem) => {
    setSelectedLeaderTeam(item);
    setNewPassword('');
    setPasswordError(null);
    setPasswordModalOpen(true);
  };

  // Submit Password Update
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeaderTeam?.leaderId) {
      setPasswordError('Leader identifier is missing.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters long.');
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordError(null);

    try {
      const res = await updateLeaderPasswordAction(selectedLeaderTeam.leaderId, newPassword);
      if (res.success) {
        setPasswordModalOpen(false);
        setNotification({
          type: 'success',
          message: `Password updated successfully for leader "${selectedLeaderTeam.leaderName}" (${selectedLeaderTeam.leaderEmail}).`,
        });
      } else {
        setPasswordError(res.error || 'Failed to update password.');
      }
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Submit Create Team & Leader
  const handleCreateTeamAndLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.teamName.trim() || !createForm.fullName.trim() || !createForm.email.trim() || !createForm.password) {
      setCreateError('All fields are required.');
      return;
    }
    if (createForm.password.length < 8) {
      setCreateError('Password must be at least 8 characters long.');
      return;
    }

    setIsCreating(true);
    setCreateError(null);

    try {
      const res = await adminCreateTeamAndLeaderAction({
        teamName: createForm.teamName,
        fullName: createForm.fullName,
        email: createForm.email,
        password: createForm.password,
        status: createForm.status,
      });

      if (res.success) {
        setCreateModalOpen(false);
        // Add new team to state
        const newItem: QueueTeamItem = {
          id: `temp-${Date.now()}`,
          name: createForm.teamName.trim(),
          status: createForm.status,
          createdAt: new Date().toISOString(),
          leaderName: createForm.fullName.trim(),
          leaderEmail: createForm.email.trim().toLowerCase(),
        };
        setTeams((prev) => [newItem, ...prev]);
        setCreateForm({
          teamName: '',
          fullName: '',
          email: '',
          password: '',
          status: 'confirmed',
        });
        setNotification({
          type: 'success',
          message: res.message || 'Team and leader account created successfully.',
        });
      } else {
        setCreateError(res.error || 'Failed to create team and leader.');
      }
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Flash message */}
      {notification && (
        <Alert
          variant={notification.type === 'error' ? 'destructive' : 'default'}
          className={`flex items-start justify-between py-3 text-xs ${
            notification.type === 'success' ? 'border-primary/40 bg-primary/10 text-primary' : ''
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-muted-foreground hover:text-foreground text-xs underline"
          >
            Dismiss
          </button>
        </Alert>
      )}

      {/* Action Bar & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg text-xs overflow-x-auto">
          {(['all', 'pending', 'confirmed', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab} (
              {tab === 'all'
                ? teams.length
                : teams.filter((t) => t.status === tab).length}
              )
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isPending && (
            <div className="flex items-center gap-1.5 text-xs text-primary font-medium animate-pulse">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Processing...</span>
            </div>
          )}

          <Button
            type="button"
            size="sm"
            onClick={() => {
              setCreateError(null);
              setCreateModalOpen(true);
            }}
            className="h-8 px-3 text-xs gap-1.5 bg-primary text-primary-foreground font-semibold shadow-xs"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Create Leader & Team</span>
          </Button>
        </div>
      </div>

      {/* Queue Table */}
      <Card className="border bg-card/60 backdrop-blur overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
              <tr>
                <th className="py-3 px-4">Team Name</th>
                <th className="py-3 px-4">Leader Name</th>
                <th className="py-3 px-4">Leader Email</th>
                <th className="py-3 px-4">Submitted Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground italic">
                    No registrations in &quot;{filter}&quot; state.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-bold text-foreground">
                      {item.name}
                    </td>
                    <td className="py-3 px-4 font-medium text-foreground">
                      {item.leaderName}
                    </td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      {item.leaderEmail || <span className="italic text-muted-foreground/60">No email</span>}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground/80 font-mono text-[11px]" suppressHydrationWarning>
                      <FormattedDate date={item.createdAt} format="date" />
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          item.status === 'confirmed'
                            ? 'default'
                            : item.status === 'rejected'
                            ? 'destructive'
                            : 'secondary'
                        }
                        className="text-[10px] px-1.5 py-0 capitalize font-semibold"
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Edit Leader Password Button */}
                        {item.leaderId && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenPasswordModal(item)}
                            className="h-7 px-2 text-xs gap-1 text-primary hover:bg-primary/10 border-primary/30"
                            title="Edit / Reset Leader Password"
                          >
                            <Key className="h-3 w-3" />
                            <span>Password</span>
                          </Button>
                        )}

                        {item.status === 'pending' && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleConfirm(item.id)}
                              disabled={isPending}
                              className="h-7 px-2 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              <CheckCircle className="h-3 w-3" />
                              <span>Confirm</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleReject(item.id)}
                              disabled={isPending}
                              className="h-7 px-2 text-xs gap-1 text-destructive hover:bg-destructive/10"
                            >
                              <XCircle className="h-3 w-3" />
                              <span>Reject</span>
                            </Button>
                          </>
                        )}

                        {(item.status === 'confirmed' || item.status === 'rejected') && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleReopen(item.id)}
                            disabled={isPending}
                            className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                            title="Reopen back to pending"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Reopen</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Edit Password Dialog */}
      <Dialog open={passwordModalOpen} onOpenChange={setPasswordModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <Key className="h-4 w-4 text-primary" />
              <span>Edit Leader Password</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Set a new secure password for team leader{' '}
              <strong className="text-foreground">{selectedLeaderTeam?.leaderName}</strong> (
              <span className="font-mono">{selectedLeaderTeam?.leaderEmail}</span>).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePassword} className="space-y-4 py-2">
            {passwordError && (
              <Alert variant="destructive" className="py-2 text-xs">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{passwordError}</span>
              </Alert>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                New Password <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter at least 8 characters..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pr-10 text-xs h-9"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                The leader will be able to sign in immediately using this new password.
              </p>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPasswordModalOpen(false)}
                disabled={isUpdatingPassword}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isUpdatingPassword || newPassword.length < 8}
                className="text-xs gap-1.5 bg-primary text-primary-foreground"
              >
                {isUpdatingPassword ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Updating...</span>
                  </>
                ) : (
                  <>
                    <Key className="h-3.5 w-3.5" />
                    <span>Update Password</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Team & Leader Dialog */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <UserPlus className="h-4 w-4 text-primary" />
              <span>Create New Team & Leader</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Manually provision a team and create a verified leader account with login credentials.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTeamAndLeader} className="space-y-3.5 py-2">
            {createError && (
              <Alert variant="destructive" className="py-2 text-xs">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{createError}</span>
              </Alert>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Team Name <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                placeholder="e.g. Cyber Guardians"
                value={createForm.teamName}
                onChange={(e) => setCreateForm({ ...createForm, teamName: e.target.value })}
                className="text-xs h-9"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Leader Full Name <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={createForm.fullName}
                  onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                  className="text-xs h-9"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Leader Email <span className="text-destructive">*</span>
                </label>
                <Input
                  type="email"
                  placeholder="leader@example.com"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="text-xs h-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Leader Password <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Set initial password (min 8 chars)..."
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="pr-10 text-xs h-9"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Initial Status
              </label>
              <select
                value={createForm.status}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    status: e.target.value as 'confirmed' | 'pending',
                  })
                }
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="confirmed">Confirmed (Active & Ready)</option>
                <option value="pending">Pending (Awaiting Approval)</option>
              </select>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
                disabled={isCreating}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreating}
                className="text-xs gap-1.5 bg-primary text-primary-foreground font-semibold"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Create Team & Leader</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
