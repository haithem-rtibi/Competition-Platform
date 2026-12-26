'use client';

import React, { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

const HELP_REGISTRY: Record<
  string,
  { title: string; description: string; impact: string }
> = {
  max_teams: {
    title: 'Maximum Teams Limit',
    description: 'The maximum total number of teams allowed to participate.',
    impact: 'Once reached, public registration automatically displays a capacity reached banner.',
  },
  max_members_per_team: {
    title: 'Maximum Members Per Team',
    description: 'The strict roster limit enforced for each individual team.',
    impact: 'Guarded atomically at the database level by row locks and triggers. Movements or additions exceeding this limit are rejected.',
  },
  registration_status: {
    title: 'Registration Status',
    description: 'Controls public access to the team leader registration portal.',
    impact: '"Open" accepts new leaders; "Closed" blocks signups; "Scheduled" uses registration deadline.',
  },
  registration_deadline: {
    title: 'Registration Deadline',
    description: 'The strict cutoff date and time for team leader signups in UTC.',
    impact: 'Evaluated server-side against PostgreSQL NOW(). Late signups are rejected.',
  },
  submission_deadline: {
    title: 'Project Submission Deadline',
    description: 'The strict cutoff date and time for team project deliverables in UTC.',
    impact: 'Team leaders cannot submit, re-upload documentation, or edit deliverable fields after this timestamp.',
  },
  leaderboard_enabled: {
    title: 'Public Leaderboard Visibility',
    description: 'Determines whether the public ranking and podium is accessible to participants.',
    impact: 'When disabled, visitors see a "Leaderboard will be unveiled soon" placeholder.',
  },
  winner_count: {
    title: 'Winner Count',
    description: 'Number of top-ranked teams highlighted on the winner podium.',
    impact: 'Visual podium styling (Gold, Silver, Bronze badges) will be applied up to this threshold.',
  },
  public_teams_enabled: {
    title: 'Public Teams Directory',
    description: 'Controls public visibility of the registered teams showcase.',
    impact: 'When enabled, anyone can browse confirmed team names, logos, and member rosters.',
  },
  captcha_enabled: {
    title: 'Cloudflare Turnstile CAPTCHA',
    description: 'Protects the public registration endpoint against automated bots and credential stuffing.',
    impact: 'Requires candidates to complete an invisible or managed Turnstile challenge before signup.',
  },
  maintenance_mode: {
    title: 'Maintenance Mode',
    description: 'Temporarily suspends public portal access for maintenance.',
    impact: 'Redirects non-admin visitors to an operational maintenance screen.',
  },
  custom_fields: {
    title: 'Dynamic Submission Deliverables',
    description: 'Configurable deliverable inputs required from each team.',
    impact: 'Enforced on the leader submission form and validated server-side.',
  },
  branding: {
    title: 'Competition Visual Identity',
    description: 'Custom primary, secondary, and accent colors, logos, and favicons.',
    impact: 'Injected via CSS custom properties dynamically across all public and leader pages.',
  },
};

interface AdminHelpProps {
  id: string;
  title?: string;
  content?: string;
  impact?: string;
}

export function AdminHelp({ id, title, content, impact }: AdminHelpProps) {
  const [isOpen, setIsOpen] = useState(false);

  const entry = HELP_REGISTRY[id] || {
    title: title || 'Operational Setting',
    description: content || 'Configures a platform operational behavior.',
    impact: impact || 'Changes take effect immediately.',
  };

  const finalTitle = title || entry.title;
  const finalDesc = content || entry.description;
  const finalImpact = impact || entry.impact;

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded-full hover:bg-muted"
        title={`Help: ${finalTitle}`}
        aria-label={`Help: ${finalTitle}`}
      >
        <HelpCircle className="h-3.5 w-3.5 text-primary/70" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-6 top-0 z-50 w-72 p-3.5 rounded-lg border bg-popover text-popover-foreground shadow-xl text-xs space-y-2 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b pb-1.5">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-primary" />
                {finalTitle}
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-muted-foreground hover:text-foreground p-0.5 rounded"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="text-muted-foreground leading-relaxed">{finalDesc}</p>
            {finalImpact && (
              <div className="p-2 rounded bg-muted/60 text-[11px] leading-snug">
                <span className="font-medium text-foreground">Operational Impact: </span>
                <span className="text-muted-foreground">{finalImpact}</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
