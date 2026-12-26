'use client';

import React, { useState } from 'react';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '@competition/ui';
import { AddMemberDialog } from './add-member-dialog';
import { EditMemberDialog, type EditableMember } from './edit-member-dialog';
import { RemoveMemberDialog } from './remove-member-dialog';
import {
  Users,
  UserPlus,
  Crown,
  Edit2,
  Trash2,
  Mail,
  Briefcase,
  AlertCircle,
} from 'lucide-react';

export interface RosterMember {
  id: string;
  fullName: string;
  email: string | null;
  roleTitle: string | null;
  isLeader: boolean;
  createdAt: string;
}

interface MemberListProps {
  members: RosterMember[];
  maxMembers: number;
}

export function MemberList({ members, maxMembers }: MemberListProps) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<EditableMember | null>(null);
  const [removingMember, setRemovingMember] = useState<{ id: string; name: string } | null>(null);

  const currentCount = members.length;
  const isFull = currentCount >= maxMembers;
  const remainingSlots = Math.max(0, maxMembers - currentCount);

  return (
    <div className="space-y-6">
      {/* Capacity & Control Header Card */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <CardTitle className="text-xl font-bold">Team Roster</CardTitle>
                <Badge
                  variant={isFull ? 'destructive' : 'secondary'}
                  className="font-mono text-xs font-semibold px-2.5 py-0.5 ml-1"
                >
                  {currentCount} / {maxMembers} {isFull ? 'FULL' : 'Members'}
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                {isFull
                  ? `Your team has reached maximum capacity (${maxMembers} members).`
                  : `You can add ${remainingSlots} more ${remainingSlots === 1 ? 'member' : 'members'} to your roster.`}
              </CardDescription>
            </div>

            <Button
              onClick={() => setAddModalOpen(true)}
              disabled={isFull}
              className="gap-1.5 font-semibold shrink-0"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Member</span>
            </Button>
          </div>
        </CardHeader>

        {/* Capacity Bar */}
        <CardContent className="pt-0">
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                isFull ? 'bg-destructive' : 'bg-primary'
              }`}
              style={{ width: `${Math.min(100, (currentCount / maxMembers) * 100)}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Roster Cards / Table */}
      <div className="space-y-3">
        {members.map((m) => (
          <Card key={m.id} className="p-4 sm:p-5 border transition-colors hover:border-primary/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base text-foreground">{m.fullName}</span>
                  {m.isLeader ? (
                    <Badge variant="default" className="text-[10px] gap-1 px-2 py-0.5 font-semibold">
                      <Crown className="h-3 w-3" />
                      Team Leader
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] font-medium text-muted-foreground">
                      Member
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-0.5">
                  {m.email && (
                    <span className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{m.email}</span>
                    </span>
                  )}
                  {m.roleTitle && (
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      <Briefcase className="h-3.5 w-3.5 text-primary" />
                      <span>{m.roleTitle}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 self-end sm:self-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setEditingMember({
                      id: m.id,
                      fullName: m.fullName,
                      email: m.email,
                      roleTitle: m.roleTitle,
                    })
                  }
                  className="gap-1 text-xs h-8"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Button>

                {!m.isLeader && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRemovingMember({ id: m.id, name: m.fullName })}
                    className="gap-1 text-xs h-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Modals */}
      <AddMemberDialog
        isOpen={addModalOpen}
        onOpenChange={setAddModalOpen}
        maxMembers={maxMembers}
        currentCount={currentCount}
      />

      <EditMemberDialog
        member={editingMember}
        isOpen={!!editingMember}
        onOpenChange={(open) => !open && setEditingMember(null)}
      />

      <RemoveMemberDialog
        memberId={removingMember?.id || null}
        memberName={removingMember?.name || null}
        isOpen={!!removingMember}
        onOpenChange={(open) => !open && setRemovingMember(null)}
      />
    </div>
  );
}
