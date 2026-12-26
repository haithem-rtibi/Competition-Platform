import React from 'react';
import Link from 'next/link';
import { Trophy, ShieldCheck } from 'lucide-react';

interface FooterProps {
  competitionName?: string;
  orgName?: string;
  description?: string;
  footerText?: string;
}

export function Footer({
  competitionName = 'Competition Platform',
  orgName = 'Competition Organization',
  description = 'High-performance, secure, and transparent competition platform engineered for modern academic, technological, and innovation challenges.',
  footerText,
}: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/30">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2 font-bold text-base">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Trophy className="h-4 w-4" />
              </div>
              <span>{competitionName}</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              {description}
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Organized by {orgName}</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
              </li>
              <li>
                <Link href="/rules" className="hover:text-foreground transition-colors">Competition Rules</Link>
              </li>
              <li>
                <Link href="/announcements" className="hover:text-foreground transition-colors">Announcements</Link>
              </li>
              <li>
                <Link href="/teams" className="hover:text-foreground transition-colors">Teams Showcase</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Participants</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/login" className="hover:text-foreground transition-colors">Account Login</Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-foreground transition-colors">Team Registration</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>{footerText || `© ${currentYear} ${orgName}. All rights reserved.`}</p>
          <div className="flex items-center gap-1">
            <span>Powered by</span>
            <span className="font-semibold text-foreground">Competition Platform</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
