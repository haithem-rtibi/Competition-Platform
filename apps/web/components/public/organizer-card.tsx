'use client';

import React, { useState } from 'react';
import type { CompetitionOrganizer } from '@competition/core';
import {
  Card,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
} from '@competition/ui';
import { User, Mail, Sparkles, FileText, ChevronRight } from 'lucide-react';
import { MarkdownRenderer } from '../common/markdown-renderer';

interface OrganizerCardProps {
  organizer: CompetitionOrganizer;
}

export function OrganizerCard({ organizer }: OrganizerCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const fullName = `${organizer.firstName} ${organizer.lastName}`;

  return (
    <>
      <Card
        onClick={() => setIsOpen(true)}
        className="group relative cursor-pointer overflow-hidden border bg-card/60 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg backdrop-blur flex flex-col justify-between"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            {organizer.photoUrl ? (
              <img
                src={organizer.photoUrl}
                alt={fullName}
                className="h-16 w-16 rounded-2xl object-cover border-2 border-border shadow-xs group-hover:border-primary/50 transition-colors"
                loading="lazy"
              />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg border border-primary/20 group-hover:scale-105 transition-transform">
                {organizer.firstName[0]}
                {organizer.lastName[0]}
              </div>
            )}
            <div className="space-y-1 min-w-0">
              <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors truncate">
                {fullName}
              </h3>
              <p className="text-xs font-semibold text-primary truncate">{organizer.roleTitle}</p>
              {organizer.email && (
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono truncate">
                  <Mail className="h-3 w-3 shrink-0" />
                  <span className="truncate">{organizer.email}</span>
                </div>
              )}
            </div>
          </div>

          {/* Bio Preview Snippet */}
          <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
            {organizer.bioMarkdown
              ? organizer.bioMarkdown.replace(/[#*`_-]/g, '').trim()
              : 'Click to view complete member profile and curriculum vitae.'}
          </p>
        </div>

        <div className="flex items-center justify-between pt-3 mt-3 border-t text-xs font-semibold text-primary/80 group-hover:text-primary transition-colors">
          <span className="flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" />
            <span>Read Bio & CV</span>
          </span>
          <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </Card>

      {/* CV / Bio Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-4 pt-1">
              {organizer.photoUrl ? (
                <img
                  src={organizer.photoUrl}
                  alt={fullName}
                  className="h-14 w-14 rounded-2xl object-cover border-2 border-primary/20 shadow-xs"
                />
              ) : (
                <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-base border">
                  {organizer.firstName[0]}
                  {organizer.lastName[0]}
                </div>
              )}
              <div className="space-y-0.5 text-left">
                <DialogTitle className="text-lg font-extrabold text-foreground">
                  {fullName}
                </DialogTitle>
                <p className="text-xs font-bold text-primary">{organizer.roleTitle}</p>
                {organizer.email && (
                  <a
                    href={`mailto:${organizer.email}`}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary font-mono transition-colors"
                  >
                    <Mail className="h-3 w-3" />
                    <span>{organizer.email}</span>
                  </a>
                )}
              </div>
            </div>
          </DialogHeader>

          <div className="pt-3 border-t space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>Curriculum Vitae & Profile</span>
            </div>

            <div className="bg-muted/15 p-4 sm:p-5 rounded-xl border max-h-[50vh] overflow-y-auto">
              <MarkdownRenderer content={organizer.bioMarkdown} />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Close Profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
