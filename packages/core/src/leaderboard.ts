import type { LeaderboardEntry } from './types/index';

export interface RawTeamScore {
  teamId: string;
  teamName: string;
  criteriaId: string;
  score: number;
  weight: number;
  members?: Array<{ fullName: string; roleTitle: string | null }>;
}

/**
 * Calculates weighted scores and ranks teams according to score.
 * Dynamic winner count support (goal.md §45, §46: 1, 3, 5, or custom).
 */
export function calculateLeaderboard(
  teamScores: RawTeamScore[],
  winnerCount: number = 3
): LeaderboardEntry[] {
  // Aggregate per team
  const teamAggregates = new Map<
    string,
    {
      teamName: string;
      weightedSum: number;
      totalWeight: number;
      criteriaScores: Record<string, number>;
      members?: Array<{ fullName: string; roleTitle: string | null }>;
    }
  >();

  for (const item of teamScores) {
    const existing = teamAggregates.get(item.teamId) || {
      teamName: item.teamName,
      weightedSum: 0,
      totalWeight: 0,
      criteriaScores: {},
      members: item.members,
    };

    existing.weightedSum += item.score * item.weight;
    existing.totalWeight += item.weight;
    existing.criteriaScores[item.criteriaId] = item.score;
    if (item.members) {
      existing.members = item.members;
    }

    teamAggregates.set(item.teamId, existing);
  }

  // Calculate final weighted averages
  const computed: Array<{
    teamId: string;
    teamName: string;
    totalScore: number;
    criteriaScores: Record<string, number>;
    members?: Array<{ fullName: string; roleTitle: string | null }>;
  }> = [];

  for (const [teamId, data] of teamAggregates.entries()) {
    const average =
      data.totalWeight > 0 ? data.weightedSum / data.totalWeight : 0;
    computed.push({
      teamId,
      teamName: data.teamName,
      totalScore: Number(average.toFixed(2)),
      criteriaScores: data.criteriaScores,
      members: data.members,
    });
  }

  // Sort descending by totalScore, then alphabetically by teamName
  computed.sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    return a.teamName.localeCompare(b.teamName);
  });

  // Assign ranks (handling ties)
  let currentRank = 1;
  return computed.map((entry, index) => {
    if (index > 0 && entry.totalScore < computed[index - 1]!.totalScore) {
      currentRank = index + 1;
    }
    return {
      ...entry,
      rank: currentRank,
      isWinner: currentRank <= winnerCount,
    };
  });
}
