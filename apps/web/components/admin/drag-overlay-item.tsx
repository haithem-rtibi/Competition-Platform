'use client';

import React from 'react';
import { Card, Badge } from '@competition/ui';
import { GripVertical, User, Crown } from 'lucide-react';

interface DragOverlayItemProps {
  fullName: string;
  email?: string | null;
  roleTitle?: string | null;
  isLeader?: boolean;
}

export function DragOverlayItem({
  fullName,
  email,
  roleTitle,
  isLeader,
}: DragOverlayItemProps) {
  return (
    <Card className="w-72 p-3 shadow-2xl border-primary ring-2 ring-primary bg-card/95 backdrop-blur cursor-grabbing rotate-2 scale-105 transition-transform">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="text-primary mt-0.5">
            <GripVertical className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-foreground truncate">
                {fullName}
              </span>
              {isLeader && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 gap-1 bg-amber-500/10 text-amber-600 border-amber-500/30">
                  <Crown className="h-2.5 w-2.5" />
                  <span>Leader</span>
                </Badge>
              )}
            </div>
            {roleTitle && (
              <p className="text-[11px] text-muted-foreground truncate">
                {roleTitle}
              </p>
            )}
            {email && (
              <p className="text-[10px] font-mono text-muted-foreground/80 truncate">
                {email}
              </p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
