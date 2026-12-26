'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@competition/ui';
import { formatDateTimeInTimezone } from '@competition/core';
import { Bell, AlertTriangle, Calendar } from 'lucide-react';

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  priority: 'normal' | 'urgent';
  publish_date: string;
}

interface AnnouncementsListProps {
  announcements: AnnouncementItem[];
  timezone?: string;
}

export function AnnouncementsList({
  announcements,
  timezone = 'Africa/Tunis',
}: AnnouncementsListProps) {
  if (announcements.length === 0) {
    return (
      <Card className="p-12 text-center space-y-3">
        <Bell className="mx-auto h-8 w-8 text-muted-foreground opacity-50" />
        <h3 className="font-semibold text-lg">No Announcements Yet</h3>
        <p className="text-sm text-muted-foreground">
          Check back regularly for competition updates, schedules, and official notices.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {announcements.map((item) => {
        const isUrgent = item.priority === 'urgent';
        const formattedDate = formatDateTimeInTimezone(item.publish_date, timezone);

        return (
          <Card
            key={item.id}
            className={`border transition-all duration-200 ${
              isUrgent
                ? 'border-destructive/60 bg-destructive/5 shadow-sm'
                : 'hover:border-primary/40'
            }`}
          >
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  {isUrgent ? (
                    <Badge variant="destructive" className="gap-1 font-semibold text-xs tracking-wide uppercase">
                      <AlertTriangle className="h-3 w-3" />
                      Urgent Announcement
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="font-medium text-xs">
                      Official Notice
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{formattedDate}</span>
                </div>
              </div>
              <CardTitle className="text-lg sm:text-xl font-bold tracking-tight">
                {item.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {item.content}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
