'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button, Badge } from '@competition/ui';
import { ThemeToggle } from '../public/theme-toggle';
import { logoutAction } from '../../lib/actions/auth';
import {
  Trophy,
  LayoutDashboard,
  Users,
  UploadCloud,
  BookOpen,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

interface LeaderNavbarProps {
  teamName: string;
  userEmail: string;
}

export function LeaderNavbar({ teamName, userEmail }: LeaderNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navLinks = [
    { href: '/leader', label: 'Overview', icon: LayoutDashboard },
    { href: '/leader/team', label: 'My Team', icon: Users },
    { href: '/leader/submission', label: 'Submission', icon: UploadCloud },
    { href: '/leader/rules', label: 'Rules', icon: BookOpen },
  ];

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logoutAction();
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand & Team Badge */}
        <div className="flex items-center gap-3">
          <Link href="/leader" className="flex items-center gap-2 font-bold text-base hover:opacity-90">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Trophy className="h-4 w-4" />
            </div>
            <span className="hidden sm:inline">Leader Portal</span>
          </Link>
          <Badge variant="secondary" className="font-mono text-xs max-w-[150px] sm:max-w-xs truncate">
            {teamName}
          </Badge>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 transition-colors hover:text-foreground ${
                  isActive ? 'text-primary font-semibold' : 'text-muted-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Controls & Logout */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          <span className="text-xs text-muted-foreground max-w-[140px] truncate" title={userEmail}>
            {userEmail}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="gap-1.5 text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </Button>
        </div>

        {/* Mobile Hamburger */}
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
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive ? 'bg-muted text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="pt-3 border-t flex flex-col gap-2 text-xs">
            <div className="text-muted-foreground truncate px-1">Signed in as: {userEmail}</div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="w-full gap-1.5 text-destructive"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
