'use client';

import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Card, Button, Badge } from '@competition/ui';
import { GripVertical, Crown, ArrowRightLeft, Trash2, Lock } from 'lucide-react';

export interface BoardMember {
  id: string;
  fullName: string;
  email?: string | null;
  roleTitle?: string | null;
  isLeader?: boolean;
}

interface MemberItemProps {
  member: BoardMember;
  teamId: string;
  teamName: string;
  onOpenMoveDialog: (member: BoardMember, teamId: string, teamName: string) => void;
  onRemoveMember?: (memberId: string, fullName: string) => void;
}

export function MemberItem({
  member,
  teamId,
  teamName,
  onOpenMoveDialog,
  onRemoveMember,
}: MemberItemProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: member.id,
    disabled: Boolean(member.isLeader),
    data: {
      type: 'member',
      member,
      teamId,
    },
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        className="p-3 rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 opacity-50 min-h-[64px]"
      />
    );
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={`p-2.5 bg-card/80 hover:bg-card border transition-all duration-150 hover:shadow-sm group ${
        member.isLeader ? 'border-amber-500/30 bg-amber-500/[0.03]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-1.5">
        {/* Left: Drag Handle or Locked Crown + Info */}
        <div className="flex items-start gap-2 min-w-0 flex-1">
          {member.isLeader ? (
            <div
              className="p-0.5 mt-0.5 text-amber-600 shrink-0 cursor-default"
              title="Team Leader (Locked to this team)"
              aria-label="Team Leader - Cannot be moved"
            >
              <Crown className="h-4 w-4" />
            </div>
          ) : (
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="text-muted-foreground/50 hover:text-foreground cursor-grab active:cursor-grabbing p-0.5 mt-0.5 rounded touch-none"
              title="Drag to transfer team"
              aria-label={`Drag ${member.fullName}`}
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold text-foreground truncate">
                {member.fullName}
              </span>
              {member.isLeader && (
                <Badge
                  variant="outline"
                  className="text-[9px] px-1 py-0 gap-0.5 bg-amber-500/10 text-amber-600 border-amber-500/30 font-semibold"
                >
                  <Crown className="h-2.5 w-2.5" />
                  <span>Leader</span>
                </Badge>
              )}
            </div>
            {member.roleTitle && (
              <p className="text-[11px] text-muted-foreground truncate leading-tight">
                {member.roleTitle}
              </p>
            )}
            {member.email && (
              <p className="text-[10px] font-mono text-muted-foreground/75 truncate mt-0.5">
                {member.email}
              </p>
            )}
          </div>
        </div>

        {/* Right: Accessible Actions or Locked Badge */}
        <div className="flex items-center gap-0.5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
          {member.isLeader ? (
            <Badge
              variant="outline"
              className="text-[9px] px-1.5 py-0.5 gap-1 bg-muted/60 text-muted-foreground border-border font-medium"
              title="Team leaders are permanently assigned to their team"
            >
              <Lock className="h-2.5 w-2.5 text-muted-foreground/80" />
              <span>Locked</span>
            </Badge>
          ) : (
            <>
              {/* Accessible [Move] Button */}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenMoveDialog(member, teamId, teamName)}
                className="h-7 px-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted"
                title="Move to another team (Accessible)"
                aria-label={`Move ${member.fullName} to another team`}
              >
                <ArrowRightLeft className="h-3 w-3" />
              </Button>

              {/* Remove Member */}
              {onRemoveMember && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemoveMember(member.id, member.fullName)}
                  className="h-7 px-1 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  title="Remove member from team"
                  aria-label={`Remove ${member.fullName}`}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
