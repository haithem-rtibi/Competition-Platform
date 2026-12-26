import React from 'react';
import type { CmsTimelineItem } from '@competition/core';
import { Card, Badge } from '@competition/ui';
import { Calendar, CheckCircle2, Flag } from 'lucide-react';

interface TimelineRoadmapProps {
  timeline?: CmsTimelineItem[];
  badge?: string;
  title?: string;
  subtitle?: string;
}

export function TimelineRoadmap({
  timeline,
  badge = 'Event Roadmap',
  title = 'Competition Stages & Deadlines',
  subtitle = 'Stay on track with key dates from initial registration to live demo day and scoring.',
}: TimelineRoadmapProps) {
  if (!timeline || timeline.length === 0) return null;

  return (
    <section className="w-full py-16 sm:py-20 border-b bg-card/30">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 space-y-10">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
            <Calendar className="h-3.5 w-3.5" />
            <span>{badge}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {timeline.map((step, idx) => (
            <Card
              key={idx}
              className="relative p-5 border bg-card/70 backdrop-blur flex flex-col justify-between space-y-4 hover:border-primary/40 transition-all duration-200"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="font-mono text-xs uppercase px-2 py-0.5">
                    {step.phase}
                  </Badge>
                  <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <Flag className="h-3.5 w-3.5" />
                  </div>
                </div>

                <div className="space-y-1">
                  <h3 className="font-bold text-sm text-foreground">{step.title}</h3>
                  <p className="text-xs font-semibold text-primary font-mono">{step.date}</p>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>

              <div className="pt-2 border-t flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <CheckCircle2 className="h-3 w-3 text-primary/70" />
                <span>Stage 0{idx + 1} of 0{timeline.length}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
