'use client';

import React, { useState, useMemo, useTransition } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { TeamColumn, type BoardTeam } from './team-column';
import { type BoardMember } from './member-item';
import { DragOverlayItem } from './drag-overlay-item';
import { MoveMemberDialog } from './move-member-dialog';
import {
  moveMemberAction,
  addMemberAdminAction,
  removeMemberAdminAction,
  renameTeamAction,
  confirmTeamAction,
  rejectTeamAction,
} from '../../lib/actions/admin';
import {
  Input,
  Button,
  Badge,
  Alert,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@competition/ui';
import {
  Search,
  Filter,
  Users,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';

interface TeamBoardProps {
  initialTeams: BoardTeam[];
  maxMembersPerTeam: number;
  competitionId: string;
}

export function TeamBoard({
  initialTeams,
  maxMembersPerTeam,
  competitionId,
}: TeamBoardProps) {
  const [teams, setTeams] = useState<BoardTeam[]>(initialTeams);
  const [activeDraggingMember, setActiveDraggingMember] = useState<{
    member: BoardMember;
    sourceTeamId: string;
  } | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [capacityFilter, setCapacityFilter] = useState<'all' | 'available' | 'full'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'rejected'>('all');

  // Flash Message / Error Notification
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Accessible Move Dialog State
  const [moveDialogMember, setMoveDialogMember] = useState<{
    member: BoardMember;
    teamId: string;
    teamName: string;
  } | null>(null);

  // Add Member Dialog State
  const [addMemberTeam, setAddMemberTeam] = useState<{
    teamId: string;
    teamName: string;
  } | null>(null);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');

  // Rename Team Dialog State
  const [renameTeamData, setRenameTeamData] = useState<{
    teamId: string;
    currentName: string;
  } | null>(null);
  const [newTeamName, setNewTeamName] = useState('');

  const [isPending, startTransition] = useTransition();

  // Sensors: require 5px movement to start drag so clicks on buttons don't trigger drag
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor)
  );

  // 1. Filtered Teams
  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      // Status filter
      if (statusFilter !== 'all' && team.status !== statusFilter) {
        return false;
      }

      // Capacity filter
      const isFull = team.members.length >= maxMembersPerTeam;
      if (capacityFilter === 'full' && !isFull) return false;
      if (capacityFilter === 'available' && isFull) return false;

      // Search query filter (matches team name or member name or member email)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTeam = team.name.toLowerCase().includes(q);
        const matchesMember = team.members.some(
          (m) =>
            m.fullName.toLowerCase().includes(q) ||
            (m.email && m.email.toLowerCase().includes(q))
        );
        if (!matchesTeam && !matchesMember) return false;
      }

      return true;
    });
  }, [teams, statusFilter, capacityFilter, searchQuery, maxMembersPerTeam]);

  // Overall statistics
  const stats = useMemo(() => {
    const totalTeams = teams.length;
    const totalMembers = teams.reduce((acc, t) => acc + t.members.length, 0);
    const fullTeams = teams.filter((t) => t.members.length >= maxMembersPerTeam).length;
    const totalSpots = totalTeams * maxMembersPerTeam;
    const vacantSpots = Math.max(0, totalSpots - totalMembers);
    return { totalTeams, totalMembers, fullTeams, vacantSpots };
  }, [teams, maxMembersPerTeam]);

  // 2. Drag & Drop Handlers
  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const data = active.data.current;
    if (data && data.type === 'member') {
      if (data.member.isLeader) {
        return;
      }
      setActiveDraggingMember({
        member: data.member,
        sourceTeamId: data.teamId,
      });
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDraggingMember(null);

    if (!over) return;

    const memberId = String(active.id);
    const destTeamId = String(over.id);
    const sourceTeamId = active.data.current?.teamId;

    if (!sourceTeamId || sourceTeamId === destTeamId) {
      return;
    }

    const destTeam = teams.find((t) => t.id === destTeamId);
    const sourceTeam = teams.find((t) => t.id === sourceTeamId);
    if (!destTeam || !sourceTeam) return;

    const memberToMove = sourceTeam.members.find((m) => m.id === memberId);
    if (!memberToMove) return;

    // Strict Leader Immutability Check
    if (memberToMove.isLeader) {
      setNotification({
        type: 'error',
        message: 'Cannot move the Team Leader to another team. Leaders are permanently assigned to their team.',
      });
      return;
    }

    // Strict Capacity Rejection Check
    if (destTeam.members.length >= maxMembersPerTeam) {
      setNotification({
        type: 'error',
        message: `Transfer rejected: Team "${destTeam.name}" is already at maximum capacity (${destTeam.members.length}/${maxMembersPerTeam}).`,
      });
      return;
    }

    // Optimistic UI Update
    const previousTeams = [...teams];
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id === sourceTeamId) {
          return {
            ...t,
            members: t.members.filter((m) => m.id !== memberId),
          };
        }
        if (t.id === destTeamId) {
          return {
            ...t,
            members: [...t.members, memberToMove],
          };
        }
        return t;
      })
    );

    // Call atomic Server Action
    startTransition(async () => {
      const res = await moveMemberAction(memberId, sourceTeamId, destTeamId);
      if (!res.success) {
        // Rollback optimistic update on failure
        setTeams(previousTeams);
        setNotification({
          type: 'error',
          message: res.error || 'Failed to move team member. Rolled back.',
        });
      } else {
        setNotification({
          type: 'success',
          message: `Transferred ${memberToMove.fullName} to "${destTeam.name}".`,
        });
      }
    });
  };

  // 3. Accessible Move Handler
  const handleAccessibleMove = async (
    memberId: string,
    sourceTeamId: string,
    destTeamId: string
  ): Promise<{ success: boolean; error?: string }> => {
    const destTeam = teams.find((t) => t.id === destTeamId);
    const sourceTeam = teams.find((t) => t.id === sourceTeamId);
    if (!destTeam || !sourceTeam) return { success: false, error: 'Team not found.' };

    if (destTeam.members.length >= maxMembersPerTeam) {
      return {
        success: false,
        error: `Team "${destTeam.name}" is full (${destTeam.members.length}/${maxMembersPerTeam}).`,
      };
    }

    const memberToMove = sourceTeam.members.find((m) => m.id === memberId);
    if (!memberToMove) return { success: false, error: 'Member not found.' };

    if (memberToMove.isLeader) {
      return {
        success: false,
        error: 'Cannot move the Team Leader to another team. Leaders are permanently assigned to their team.',
      };
    }

    const previousTeams = [...teams];
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id === sourceTeamId) {
          return { ...t, members: t.members.filter((m) => m.id !== memberId) };
        }
        if (t.id === destTeamId) {
          return { ...t, members: [...t.members, memberToMove] };
        }
        return t;
      })
    );

    const res = await moveMemberAction(memberId, sourceTeamId, destTeamId);
    if (!res.success) {
      setTeams(previousTeams);
      return { success: false, error: res.error };
    }

    setNotification({
      type: 'success',
      message: `Transferred ${memberToMove.fullName} to "${destTeam.name}".`,
    });
    return { success: true };
  };

  // 4. Add Member Action
  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addMemberTeam || !newMemberName.trim()) return;

    if (newMemberRole && /leader/i.test(newMemberRole)) {
      setNotification({
        type: 'error',
        message: 'A team can only have one Team Leader. Additional members must have a regular role.',
      });
      return;
    }

    startTransition(async () => {
      const res = await addMemberAdminAction(
        addMemberTeam.teamId,
        newMemberName,
        newMemberEmail || undefined,
        newMemberRole || undefined
      );

      if (res.success) {
        setTeams((prev) =>
          prev.map((t) => {
            if (t.id === addMemberTeam.teamId) {
              return {
                ...t,
                members: [
                  ...t.members,
                  {
                    id: crypto.randomUUID(),
                    fullName: newMemberName.trim(),
                    email: newMemberEmail.trim() || null,
                    roleTitle: newMemberRole.trim() || null,
                    isLeader: false,
                  },
                ],
              };
            }
            return t;
          })
        );
        setAddMemberTeam(null);
        setNewMemberName('');
        setNewMemberEmail('');
        setNewMemberRole('');
        setNotification({ type: 'success', message: 'Member added to team.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to add member.' });
      }
    });
  };

  // 5. Remove Member Action
  const handleRemoveMember = async (teamId: string, memberId: string, memberName: string) => {
    const targetTeam = teams.find((t) => t.id === teamId);
    const targetMember = targetTeam?.members.find((m) => m.id === memberId);

    if (targetMember?.isLeader) {
      setNotification({
        type: 'error',
        message: 'Cannot remove the Team Leader from the team roster.',
      });
      return;
    }

    if (!confirm(`Are you sure you want to remove "${memberName}" from this team?`)) {
      return;
    }

    const previous = [...teams];
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? { ...t, members: t.members.filter((m) => m.id !== memberId) }
          : t
      )
    );

    startTransition(async () => {
      const res = await removeMemberAdminAction(teamId, memberId);
      if (!res.success) {
        setTeams(previous);
        setNotification({ type: 'error', message: res.error || 'Failed to remove member.' });
      } else {
        setNotification({ type: 'success', message: `Removed ${memberName}.` });
      }
    });
  };

  // 6. Rename Team Action
  const handleRenameTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTeamData || !newTeamName.trim()) return;

    startTransition(async () => {
      const res = await renameTeamAction(renameTeamData.teamId, newTeamName);
      if (res.success) {
        setTeams((prev) =>
          prev.map((t) =>
            t.id === renameTeamData.teamId ? { ...t, name: newTeamName.trim() } : t
          )
        );
        setRenameTeamData(null);
        setNewTeamName('');
        setNotification({ type: 'success', message: 'Team renamed successfully.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to rename team.' });
      }
    });
  };

  // 7. Confirm Team Action
  const handleConfirmTeam = async (teamId: string) => {
    startTransition(async () => {
      const res = await confirmTeamAction(teamId);
      if (res.success) {
        setTeams((prev) =>
          prev.map((t) => (t.id === teamId ? { ...t, status: 'confirmed' } : t))
        );
        setNotification({ type: 'success', message: 'Team registration confirmed.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to confirm team.' });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Flash Notification */}
      {notification && (
        <Alert
          variant={notification.type === 'error' ? 'destructive' : 'default'}
          className={`flex items-start justify-between py-3 text-xs ${
            notification.type === 'success'
              ? 'border-primary/40 bg-primary/10 text-primary'
              : ''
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
            className="text-muted-foreground hover:text-foreground text-xs underline ml-2"
          >
            Dismiss
          </button>
        </Alert>
      )}

      {/* Operational Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg border bg-card/60 backdrop-blur">
          <p className="text-[11px] font-medium text-muted-foreground">Total Teams</p>
          <p className="text-xl font-extrabold text-foreground">{stats.totalTeams}</p>
        </div>
        <div className="p-3 rounded-lg border bg-card/60 backdrop-blur">
          <p className="text-[11px] font-medium text-muted-foreground">Total Participants</p>
          <p className="text-xl font-extrabold text-foreground">{stats.totalMembers}</p>
        </div>
        <div className="p-3 rounded-lg border bg-card/60 backdrop-blur">
          <p className="text-[11px] font-medium text-muted-foreground">Full Teams</p>
          <p className="text-xl font-extrabold text-amber-600">{stats.fullTeams}</p>
        </div>
        <div className="p-3 rounded-lg border bg-card/60 backdrop-blur">
          <p className="text-[11px] font-medium text-muted-foreground">Vacant Roster Spots</p>
          <p className="text-xl font-extrabold text-emerald-600">{stats.vacantSpots}</p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border bg-card/60 backdrop-blur">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams or members..."
            className="pl-9 h-9 text-xs"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          {/* Capacity Filter */}
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg">
            {(['all', 'available', 'full'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setCapacityFilter(filter)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                  capacityFilter === filter
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>

          {isPending && (
            <div className="flex items-center gap-1.5 text-xs text-primary font-medium animate-pulse ml-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Saving...</span>
            </div>
          )}
        </div>
      </div>

      {/* Drag & Drop Board Container */}
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        autoScroll={{ layoutShiftCompensation: false }}
      >
        <div className="relative">
          {/* Multi-Team Board: Horizontal Scroll Container */}
          <div className="flex gap-4 overflow-x-auto pb-6 pt-2 px-1 scrollbar-thin scrollbar-thumb-muted-foreground/20 min-h-[500px]">
            {filteredTeams.length === 0 ? (
              <div className="flex flex-col items-center justify-center w-full py-16 text-center text-muted-foreground">
                <Users className="h-10 w-10 mb-2 stroke-1 opacity-50" />
                <p className="font-semibold text-sm">No teams found matching filters</p>
                <p className="text-xs text-muted-foreground/80 mt-1">
                  Adjust your search or filter settings to view teams.
                </p>
              </div>
            ) : (
              filteredTeams.map((team) => (
                <TeamColumn
                  key={team.id}
                  team={team}
                  maxMembersPerTeam={maxMembersPerTeam}
                  activeDraggingMemberTeamId={activeDraggingMember?.sourceTeamId || null}
                  onOpenMoveDialog={(member, teamId, teamName) =>
                    setMoveDialogMember({ member, teamId, teamName })
                  }
                  onOpenAddMember={(teamId, teamName) =>
                    setAddMemberTeam({ teamId, teamName })
                  }
                  onRemoveMember={(tId, mId, mName) =>
                    handleRemoveMember(tId, mId, mName)
                  }
                  onRenameTeam={(tId, cName) => {
                    setRenameTeamData({ teamId: tId, currentName: cName });
                    setNewTeamName(cName);
                  }}
                  onConfirmTeam={handleConfirmTeam}
                />
              ))
            )}
          </div>
        </div>

        {/* Drag Overlay: follows pointer smoothly without layout shift */}
        <DragOverlay dropAnimation={null}>
          {activeDraggingMember ? (
            <DragOverlayItem
              fullName={activeDraggingMember.member.fullName}
              email={activeDraggingMember.member.email}
              roleTitle={activeDraggingMember.member.roleTitle}
              isLeader={activeDraggingMember.member.isLeader}
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Accessible Move Member Modal */}
      {moveDialogMember && (
        <MoveMemberDialog
          isOpen={true}
          onClose={() => setMoveDialogMember(null)}
          member={{
            id: moveDialogMember.member.id,
            fullName: moveDialogMember.member.fullName,
            currentTeamId: moveDialogMember.teamId,
            currentTeamName: moveDialogMember.teamName,
          }}
          teams={teams.map((t) => ({
            id: t.id,
            name: t.name,
            memberCount: t.members.length,
            maxMembers: maxMembersPerTeam,
          }))}
          onMove={handleAccessibleMove}
        />
      )}

      {/* Add Member Dialog */}
      {addMemberTeam && (
        <Dialog open={true} onOpenChange={() => setAddMemberTeam(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Member to {addMemberTeam.teamName}</DialogTitle>
              <DialogDescription>
                Directly register a participant record to this team roster.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddMemberSubmit} className="space-y-3 py-2">
              <div className="space-y-1">
                <label className="text-xs font-medium">Full Name *</label>
                <Input
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="e.g. Alex Smith"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Email (optional)</label>
                <Input
                  type="email"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="e.g. alex@example.com"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Role Title (optional)</label>
                <Input
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  placeholder="e.g. Backend Developer"
                />
              </div>
              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddMemberTeam(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending || !newMemberName.trim()}>
                  {isPending ? 'Adding...' : 'Add Member'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Rename Team Dialog */}
      {renameTeamData && (
        <Dialog open={true} onOpenChange={() => setRenameTeamData(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Rename Team</DialogTitle>
              <DialogDescription>
                Update the official name of this team.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleRenameTeamSubmit} className="space-y-3 py-2">
              <div className="space-y-1">
                <label className="text-xs font-medium">Team Name *</label>
                <Input
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="e.g. Cyber Ninjas"
                  required
                />
              </div>
              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRenameTeamData(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending || !newTeamName.trim()}>
                  {isPending ? 'Renaming...' : 'Save Name'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
