'use client';

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  Badge,
  Button,
} from '@competition/ui';
import { MemberItem, type BoardMember } from './member-item';
import {
  Users,
  AlertTriangle,
  Plus,
  MoreVertical,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
} from 'lucide-react';

export interface BoardTeam {
  id: string;
  name: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'disabled';
  members: BoardMember[];
}

interface TeamColumnProps {
  team: BoardTeam;
  maxMembersPerTeam: number;
  activeDraggingMemberTeamId: string | null;
  onOpenMoveDialog: (member: BoardMember, teamId: string, teamName: string) => void;
  onOpenAddMember: (teamId: string, teamName: string) => void;
  onRemoveMember: (teamId: string, memberId: string, memberName: string) => void;
  onRenameTeam: (teamId: string, currentName: string) => void;
  onConfirmTeam?: (teamId: string) => void;
  onRejectTeam?: (teamId: string) => void;
}

export function TeamColumn({
  team,
  maxMembersPerTeam,
  activeDraggingMemberTeamId,
  onOpenMoveDialog,
  onOpenAddMember,
  onRemoveMember,
  onRenameTeam,
  onConfirmTeam,
  onRejectTeam,
}: TeamColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: team.id,
    data: {
      type: 'team',
      teamId: team.id,
      capacity: team.members.length,
      maxCapacity: maxMembersPerTeam,
    },
  });

  const memberCount = team.members.length;
  const isFull = memberCount >= maxMembersPerTeam;
  const isSourceOfDrag = activeDraggingMemberTeamId === team.id;
  const isDragActive = activeDraggingMemberTeamId !== null;

  // Rejection condition: when dragging, hovering over this team, this team is full and NOT the member's current team
  const isDropRejected = isOver && isFull && !isSourceOfDrag;
  const isDropAllowed = isOver && !isFull && !isSourceOfDrag;

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col w-72 sm:w-80 shrink-0 rounded-xl border bg-card/60 backdrop-blur transition-all duration-200 select-none ${
        isDropRejected
          ? 'border-destructive ring-2 ring-destructive/50 bg-destructive/10'
          : isDropAllowed
          ? 'border-primary ring-2 ring-primary/40 bg-primary/5'
          : isDragActive && !isFull && !isSourceOfDrag
          ? 'border-dashed border-primary/40'
          : 'border-border'
      }`}
    >
      {/* Column Header */}
      <div className="p-3.5 border-b space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-sm text-foreground truncate" title={team.name}>
              {team.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge
                variant={
                  team.status === 'confirmed'
                    ? 'default'
                    : team.status === 'rejected'
                    ? 'destructive'
                    : 'secondary'
                }
                className="text-[10px] px-1.5 py-0 capitalize"
              >
                {team.status}
              </Badge>
              {team.status === 'pending' && onConfirmTeam && (
                <button
                  type="button"
                  onClick={() => onConfirmTeam(team.id)}
                  className="text-[11px] text-emerald-600 hover:text-emerald-700 font-medium hover:underline flex items-center gap-0.5"
                  title="Confirm team registration"
                >
                  <CheckCircle className="h-3 w-3" />
                  <span>Confirm</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onRenameTeam(team.id, team.name)}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Rename team"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Capacity Indicator Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Users className="h-3 w-3" />
              <span>Capacity</span>
            </span>
            <span
              className={`font-mono text-[11px] font-bold ${
                isFull ? 'text-destructive' : 'text-foreground'
              }`}
            >
              {memberCount} / {maxMembersPerTeam}
              {isFull && ' (FULL)'}
            </span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isFull
                  ? 'bg-destructive'
                  : memberCount / maxMembersPerTeam >= 0.8
                  ? 'bg-amber-500'
                  : 'bg-primary'
              }`}
              style={{
                width: `${Math.min(100, (memberCount / maxMembersPerTeam) * 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Visual Rejection Warning */}
        {isDropRejected && (
          <div className="flex items-center gap-1.5 text-[11px] text-destructive font-semibold animate-pulse pt-1">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Capacity reached. Drop rejected!</span>
          </div>
        )}
      </div>

      {/* Member Cards List */}
      <div className="p-2.5 flex-1 space-y-2 min-h-[140px] max-h-[calc(100vh-280px)] overflow-y-auto">
        {team.members.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-28 text-center text-muted-foreground/60 border border-dashed rounded-lg p-3 text-xs">
            <Users className="h-5 w-5 mb-1 stroke-1" />
            <span>No members yet</span>
            <span className="text-[10px]">Drag a member here or add one</span>
          </div>
        ) : (
          team.members.map((member) => (
            <MemberItem
              key={member.id}
              member={member}
              teamId={team.id}
              teamName={team.name}
              onOpenMoveDialog={onOpenMoveDialog}
              onRemoveMember={(mId, mName) => onRemoveMember(team.id, mId, mName)}
            />
          ))
        )}
      </div>

      {/* Column Footer: Add Member button */}
      <div className="p-2 border-t bg-muted/20">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onOpenAddMember(team.id, team.name)}
          disabled={isFull}
          className="w-full h-8 text-xs text-muted-foreground hover:text-foreground justify-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{isFull ? 'Team Full' : 'Add Member'}</span>
        </Button>
      </div>
    </div>
  );
}
