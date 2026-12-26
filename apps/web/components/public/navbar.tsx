'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@competition/ui';
import { ThemeToggle } from './theme-toggle';
import { Trophy, Menu, X, ArrowRight } from 'lucide-react';

interface NavbarProps {
  competitionName?: string;
  publicTeamsEnabled?: boolean;
  registrationOpen?: boolean;
  leaderboardEnabled?: boolean;
}

export function Navbar({
  competitionName = 'Competition Platform',
  publicTeamsEnabled = true,
  registrationOpen = true,
  leaderboardEnabled = true,
}: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/rules', label: 'Rules' },
    { href: '/announcements', label: 'Announcements' },
    ...(publicTeamsEnabled ? [{ href: '/teams', label: 'Teams' }] : []),
    ...(leaderboardEnabled ? [{ href: '/leaderboard', label: 'Leaderboard' }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand Logo & Name */}
        <Link href="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight hover:opacity-90 transition-opacity">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Trophy className="h-5 w-5" />
          </div>
          <span className="truncate max-w-[200px] sm:max-w-xs">{competitionName}</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-foreground ${
                  isActive ? 'text-primary font-semibold' : 'text-muted-foreground'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Action Controls & Auth */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Login</Link>
          </Button>
          {registrationOpen && (
            <Button size="sm" asChild>
              <Link href="/register" className="gap-1.5">
                <span>Register</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b bg-background px-4 py-4 space-y-3">
          <nav className="flex flex-col space-y-2">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive ? 'bg-muted text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="pt-3 border-t flex flex-col gap-2">
            <Button variant="outline" asChild className="w-full">
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>Login</Link>
            </Button>
            {registrationOpen && (
              <Button asChild className="w-full">
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>Register Team</Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
