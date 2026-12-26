'use client';

import React, { useState, useMemo } from 'react';
import type { LeaderboardEntry } from '@competition/core';
import {
  Input,
  Badge,
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@competition/ui';
import { Search, Trophy, Medal, Award, Users, ChevronRight } from 'lucide-react';
import { ScoreBreakdownDialog, type ScoreBreakdownCriteria } from './score-breakdown';

interface RankingTableProps {
  entries: LeaderboardEntry[];
  showScores: boolean;
  showRanking: boolean;
  showTeamMembers: boolean;
  criteria?: ScoreBreakdownCriteria[];
}

export function RankingTable({
  entries,
  showScores,
  showRanking,
  showTeamMembers,
  criteria = [],
}: RankingTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeam, setSelectedTeam] = useState<LeaderboardEntry | null>(null);

  const filteredEntries = useMemo(() => {
    if (!searchTerm.trim()) return entries;
    const term = searchTerm.toLowerCase();
    return entries.filter((e) => {
      const matchName = e.teamName.toLowerCase().includes(term);
      const matchMember = e.members?.some((m) =>
        m.fullName.toLowerCase().includes(term)
      );
      return matchName || matchMember;
    });
  }, [entries, searchTerm]);

  return (
    <div className="w-full space-y-4">
      {/* Search Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search teams or members..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
        <span className="text-xs text-muted-foreground font-mono self-end sm:self-center">
          Showing {filteredEntries.length} of {entries.length} teams
        </span>
      </div>

      {/* Table Container */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              {showRanking && (
                <TableHead className="w-16 text-center text-xs font-bold uppercase tracking-wider">
                  Rank
                </TableHead>
              )}
              <TableHead className="text-xs font-bold uppercase tracking-wider">Team</TableHead>
              {showTeamMembers && (
                <TableHead className="text-xs font-bold uppercase tracking-wider hidden md:table-cell">
                  Members
                </TableHead>
              )}
              {showScores && (
                <TableHead className="text-right text-xs font-bold uppercase tracking-wider">
                  Score
                </TableHead>
              )}
              {showScores && criteria.length > 0 && (
                <TableHead className="w-24 text-center text-xs font-bold uppercase tracking-wider">
                  Details
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEntries.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4 + (showTeamMembers ? 1 : 0)}
                  className="text-center py-8 text-xs text-muted-foreground"
                >
                  No teams match your search criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredEntries.map((entry) => {
                const isFirst = entry.rank === 1;
                const isSecond = entry.rank === 2;
                const isThird = entry.rank === 3;

                return (
                  <TableRow
                    key={entry.teamId}
                    className={`transition-colors ${
                      entry.isWinner ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/40'
                    }`}
                  >
                    {/* Rank Column */}
                    {showRanking && (
                      <TableCell className="text-center">
                        {isFirst ? (
                          <span
                            className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold text-xs"
                            title="1st Place"
                          >
                            <Trophy className="h-4 w-4" />
                          </span>
                        ) : isSecond ? (
                          <span
                            className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-slate-300/40 text-slate-700 dark:text-slate-300 font-bold text-xs"
                            title="2nd Place"
                          >
                            <Medal className="h-4 w-4" />
                          </span>
                        ) : isThird ? (
                          <span
                            className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-amber-700/20 text-amber-700 dark:text-amber-400 font-bold text-xs"
                            title="3rd Place"
                          >
                            <Award className="h-4 w-4" />
                          </span>
                        ) : (
                          <span className="font-mono text-xs font-bold text-muted-foreground">
                            #{entry.rank}
                          </span>
                        )}
                      </TableCell>
                    )}

                    {/* Team Name */}
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-foreground">
                          {entry.teamName}
                        </span>
                        {/* Mobile Member List */}
                        {showTeamMembers && entry.members && entry.members.length > 0 && (
                          <span className="text-[11px] text-muted-foreground md:hidden truncate max-w-[200px]">
                            {entry.members.map((m) => m.fullName).join(', ')}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Desktop Members Column */}
                    {showTeamMembers && (
                      <TableCell className="hidden md:table-cell">
                        {entry.members && entry.members.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-sm">
                            {entry.members.map((m, idx) => (
                              <Badge
                                key={idx}
                                variant="outline"
                                className="text-[10px] bg-background/50"
                              >
                                {m.fullName}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">—</span>
                        )}
                      </TableCell>
                    )}

                    {/* Total Score Column */}
                    {showScores && (
                      <TableCell className="text-right">
                        <span className="font-mono font-bold text-sm text-primary">
                          {entry.totalScore.toFixed(2)}
                        </span>
                      </TableCell>
                    )}

                    {/* Breakdown Button */}
                    {showScores && criteria.length > 0 && (
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedTeam(entry)}
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <span>Breakdown</span>
                          <ChevronRight className="h-3 w-3 ml-0.5" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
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
