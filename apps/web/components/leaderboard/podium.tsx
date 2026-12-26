'use client';

import React, { useState } from 'react';
import type { LeaderboardEntry } from '@competition/core';
import { Badge, Button } from '@competition/ui';
import { Trophy, Medal, Award, Users, ChevronRight, Crown } from 'lucide-react';
import { ScoreBreakdownDialog, type ScoreBreakdownCriteria } from './score-breakdown';

interface PodiumProps {
  winners: LeaderboardEntry[];
  winnerCount: number;
  showScores: boolean;
  showRanking: boolean;
  showTeamMembers: boolean;
  criteria?: ScoreBreakdownCriteria[];
}

export function Podium({
  winners,
  winnerCount,
  showScores,
  showRanking,
  showTeamMembers,
  criteria = [],
}: PodiumProps) {
  const [selectedTeam, setSelectedTeam] = useState<LeaderboardEntry | null>(null);

  if (!winners || winners.length === 0) {
    return null;
  }

  // 1. Single Champion Layout (winnerCount === 1 or exactly 1 winner)
  if (winnerCount === 1 || winners.length === 1) {
    const champ = winners[0];
    return (
      <div className="w-full flex flex-col items-center justify-center py-8">
        <div className="relative w-full max-w-md group">
          {/* Champion Card */}
          <div className="relative rounded-2xl border-2 border-amber-400/60 bg-linear-to-b from-amber-500/10 via-amber-500/5 to-transparent p-6 sm:p-8 text-center shadow-xl shadow-amber-500/10 backdrop-blur-xs flex flex-col items-center space-y-4">
            <div className="relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Crown className="h-7 w-7 text-amber-500 animate-bounce" />
              </div>
              <div className="h-20 w-20 rounded-full bg-linear-to-tr from-amber-500 to-yellow-300 flex items-center justify-center text-amber-950 shadow-lg shadow-amber-500/30">
                <Trophy className="h-10 w-10" />
              </div>
            </div>

            <div className="space-y-1">
              {showRanking && (
                <Badge className="bg-amber-500 text-amber-950 font-bold px-3 py-0.5 text-xs uppercase tracking-wider">
                  Grand Champion
                </Badge>
              )}
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground truncate max-w-[280px] sm:max-w-xs">
                {champ.teamName}
              </h3>
            </div>

            {showScores && (
              <div className="inline-flex items-baseline gap-1 px-4 py-1.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-mono">
                <span className="text-2xl font-black">{champ.totalScore.toFixed(2)}</span>
                <span className="text-xs font-semibold uppercase">pts</span>
              </div>
            )}

            {showTeamMembers && champ.members && champ.members.length > 0 && (
              <div className="w-full pt-2 border-t border-amber-500/20">
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground mb-1.5">
                  <Users className="h-3.5 w-3.5 text-amber-500" />
                  <span>Team Roster ({champ.members.length})</span>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {champ.members.map((m, idx) => (
                    <Badge
                      key={idx}
                      variant="outline"
                      className="text-[11px] bg-background/60 border-amber-500/30 text-foreground"
                    >
                      {m.fullName}
                      {m.roleTitle ? ` (${m.roleTitle})` : ''}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {showScores && criteria.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedTeam(champ)}
                className="text-xs text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 gap-1"
              >
                <span>View Score Breakdown</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {selectedTeam && (
          <ScoreBreakdownDialog
            open={!!selectedTeam}
            onOpenChange={(open) => !open && setSelectedTeam(null)}
            teamName={selectedTeam.teamName}
            totalScore={selectedTeam.totalScore}
            criteria={criteria}
            criteriaScores={selectedTeam.criteriaScores}
          />
        )}
      </div>
    );
  }

  // 2. Multi-Winner Layout (Classic 3-tiered podium + extended laureates for 5 or custom)
  const first = winners[0];
  const second = winners.length > 1 ? winners[1] : null;
  const third = winners.length > 2 ? winners[2] : null;
  const extendedWinners = winners.slice(3, winnerCount);

  return (
    <div className="w-full space-y-10 py-6">
      {/* Olympic Podium (Top 3) */}
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
        <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 items-end justify-center px-4">
          {/* 2nd Place - Silver (Left on desktop) */}
          {second && (
            <div className="order-2 sm:order-1 flex flex-col items-center">
              {/* Card info */}
              <div className="w-full max-w-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-linear-to-b from-slate-200/40 dark:from-slate-800/40 to-card p-4 text-center shadow-md space-y-2 mb-2 backdrop-blur-xs">
                <div className="inline-flex p-2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-xs">
                  <Medal className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground truncate" title={second.teamName}>
                    {second.teamName}
                  </h4>
                  {showScores && (
                    <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                      {second.totalScore.toFixed(2)} pts
                    </p>
                  )}
                </div>
                {showTeamMembers && second.members && second.members.length > 0 && (
                  <p className="text-[10px] text-muted-foreground truncate">
                    {second.members.map((m) => m.fullName).join(', ')}
                  </p>
                )}
                {showScores && criteria.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedTeam(second)}
                    className="h-7 text-[10px] text-muted-foreground hover:text-foreground w-full"
                  >
                    Breakdown
                  </Button>
                )}
              </div>
              {/* Pedestal */}
              <div className="w-full max-w-xs h-28 sm:h-36 rounded-t-xl bg-linear-to-t from-slate-300 to-slate-200 dark:from-slate-800 dark:to-slate-700/80 border-t-2 border-slate-400 flex flex-col items-center justify-center shadow-inner">
                <span className="text-3xl sm:text-4xl font-black text-slate-600 dark:text-slate-300">
                  2
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  2nd Place
                </span>
              </div>
            </div>
          )}

          {/* 1st Place - Gold (Center, elevated) */}
          {first && (
            <div className="order-1 sm:order-2 flex flex-col items-center">
              {/* Card info */}
              <div className="w-full max-w-xs rounded-xl border-2 border-amber-400/80 bg-linear-to-b from-amber-400/20 via-amber-400/5 to-card p-5 text-center shadow-lg shadow-amber-500/10 space-y-2 mb-2 backdrop-blur-xs">
                <div className="relative inline-block">
                  <Crown className="absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-5 text-amber-500" />
                  <div className="p-3 rounded-full bg-linear-to-tr from-amber-500 to-yellow-300 text-amber-950 shadow-md">
                    <Trophy className="h-7 w-7" />
                  </div>
                </div>
                <div>
                  <Badge className="bg-amber-500 text-amber-950 font-bold px-2 py-0 text-[10px] uppercase tracking-wider mb-1">
                    1st Place
                  </Badge>
                  <h4 className="font-extrabold text-base text-foreground truncate" title={first.teamName}>
                    {first.teamName}
                  </h4>
                  {showScores && (
                    <p className="text-sm font-mono font-black text-amber-600 dark:text-amber-400">
                      {first.totalScore.toFixed(2)} pts
                    </p>
                  )}
                </div>
                {showTeamMembers && first.members && first.members.length > 0 && (
                  <p className="text-[11px] text-muted-foreground truncate">
                    {first.members.map((m) => m.fullName).join(', ')}
                  </p>
                )}
                {showScores && criteria.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedTeam(first)}
                    className="h-7 text-[10px] text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 w-full"
                  >
                    Breakdown
                  </Button>
                )}
              </div>
              {/* Pedestal */}
              <div className="w-full max-w-xs h-36 sm:h-48 rounded-t-xl bg-linear-to-t from-amber-400/80 to-amber-300/80 dark:from-amber-600/60 dark:to-amber-500/60 border-t-4 border-amber-400 flex flex-col items-center justify-center shadow-lg">
                <span className="text-4xl sm:text-5xl font-black text-amber-950 dark:text-amber-100">
                  1
                </span>
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                  Champion
                </span>
              </div>
            </div>
          )}

          {/* 3rd Place - Bronze (Right on desktop) */}
          {third && (
            <div className="order-3 sm:order-3 flex flex-col items-center">
              {/* Card info */}
              <div className="w-full max-w-xs rounded-xl border border-amber-700/40 dark:border-amber-800/60 bg-linear-to-b from-amber-700/10 to-card p-4 text-center shadow-md space-y-2 mb-2 backdrop-blur-xs">
                <div className="inline-flex p-2 rounded-full bg-amber-700/20 text-amber-700 dark:text-amber-400 shadow-xs">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground truncate" title={third.teamName}>
                    {third.teamName}
                  </h4>
                  {showScores && (
                    <p className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400">
                      {third.totalScore.toFixed(2)} pts
                    </p>
                  )}
                </div>
                {showTeamMembers && third.members && third.members.length > 0 && (
                  <p className="text-[10px] text-muted-foreground truncate">
                    {third.members.map((m) => m.fullName).join(', ')}
                  </p>
                )}
                {showScores && criteria.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedTeam(third)}
                    className="h-7 text-[10px] text-muted-foreground hover:text-foreground w-full"
                  >
                    Breakdown
                  </Button>
                )}
              </div>
              {/* Pedestal */}
              <div className="w-full max-w-xs h-20 sm:h-28 rounded-t-xl bg-linear-to-t from-amber-700/40 to-amber-600/30 dark:from-amber-900/60 dark:to-amber-800/50 border-t-2 border-amber-600 flex flex-col items-center justify-center shadow-inner">
                <span className="text-2xl sm:text-3xl font-black text-amber-800 dark:text-amber-300">
                  3
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  3rd Place
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Extended Winners (4th, 5th, or up to configured winnerCount) */}
      {extendedWinners.length > 0 && (
        <div className="max-w-4xl mx-auto px-4 space-y-4">
          <div className="flex items-center gap-2 border-b pb-2">
            <Award className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Official Laureates (Top {winnerCount})
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {extendedWinners.map((winner) => (
              <div
                key={winner.teamId}
                className="flex items-center justify-between p-3.5 rounded-xl border bg-card/60 hover:bg-card transition-colors shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs shrink-0 font-mono">
                    #{winner.rank}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold truncate text-foreground">
                      {winner.teamName}
                    </h4>
                    {showTeamMembers && winner.members && winner.members.length > 0 && (
                      <p className="text-[11px] text-muted-foreground truncate">
                        {winner.members.map((m) => m.fullName).join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {showScores && (
                    <span className="text-xs font-mono font-bold text-foreground">
                      {winner.totalScore.toFixed(2)} pts
                    </span>
                  )}
                  {showScores && criteria.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedTeam(winner)}
                      className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                    >
                      Details
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedTeam && (
        <ScoreBreakdownDialog
          open={!!selectedTeam}
          onOpenChange={(open) => !open && setSelectedTeam(null)}
          teamName={selectedTeam.teamName}
          totalScore={selectedTeam.totalScore}
          criteria={criteria}
          criteriaScores={selectedTeam.criteriaScores}
        />
      )}
    </div>
  );
}
