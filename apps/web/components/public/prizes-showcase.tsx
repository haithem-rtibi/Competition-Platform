import React from 'react';
import type { CmsPrizeItem } from '@competition/core';
import { Card, Badge } from '@competition/ui';
import { Trophy, Award, Medal, Sparkles } from 'lucide-react';

interface PrizesShowcaseProps {
  prizes?: CmsPrizeItem[];
  badge?: string;
  title?: string;
  subtitle?: string;
}

export function PrizesShowcase({
  prizes,
  badge = 'Prizes & Recognition',
  title = 'Rewards for Excellence',
  subtitle = 'Top performing engineering teams receive prestigious honors, hardware kits, and financial sponsorship.',
}: PrizesShowcaseProps) {
  if (!prizes || prizes.length === 0) return null;

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          icon: Trophy,
          label: '1st Place',
          color: 'from-amber-500/20 via-amber-500/10 to-transparent border-amber-500/40 text-amber-500',
          badgeBg: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
        };
      case 2:
        return {
          icon: Medal,
          label: '2nd Place',
          color: 'from-slate-400/20 via-slate-400/10 to-transparent border-slate-400/40 text-slate-400',
          badgeBg: 'bg-slate-400/10 text-slate-400 border-slate-400/30',
        };
      case 3:
        return {
          icon: Award,
          label: '3rd Place',
          color: 'from-amber-700/20 via-amber-700/10 to-transparent border-amber-700/40 text-amber-600',
          badgeBg: 'bg-amber-700/10 text-amber-600 border-amber-700/30',
        };
      default:
        return {
          icon: Award,
          label: `Honorable Mention`,
          color: 'from-primary/20 via-primary/10 to-transparent border-primary/30 text-primary',
          badgeBg: 'bg-primary/10 text-primary border-primary/20',
        };
    }
  };

  return (
    <section className="w-full py-16 sm:py-20 border-b bg-gradient-to-b from-muted/5 via-muted/15 to-background">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 space-y-10">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
            <Trophy className="h-3.5 w-3.5" />
            <span>{badge}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {prizes.map((prize, idx) => {
            const rankStyle = getRankBadge(prize.rank || idx + 1);
            const Icon = rankStyle.icon;
            const isFirst = (prize.rank || idx + 1) === 1;

            return (
              <Card
                key={idx}
                className={`relative overflow-hidden p-6 sm:p-7 flex flex-col justify-between border bg-card/70 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  isFirst ? 'ring-2 ring-amber-500/30 shadow-lg' : ''
                }`}
              >
                {/* Ambient glow top header */}
                <div
                  className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
                    isFirst ? 'from-amber-400 via-amber-500 to-amber-600' : 'from-primary/50 to-primary/10'
                  }`}
                />

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className={`font-bold text-xs uppercase px-2.5 py-0.5 ${rankStyle.badgeBg}`}>
                      {rankStyle.label}
                    </Badge>
                    <div className={`p-2.5 rounded-xl border bg-card ${rankStyle.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-extrabold text-lg text-foreground">{prize.title}</h3>
                    <p className="text-2xl font-black text-primary tracking-tight">{prize.reward}</p>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {prize.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span>Verified Platform Award</span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
