import { describe, it, expect } from 'vitest';
import { calculateLeaderboard, type RawTeamScore } from '../src/leaderboard';

describe('Leaderboard Ranking Engine', () => {
  const sampleScores: RawTeamScore[] = [
    // Team A: Criteria 1 (weight 1) = 80, Criteria 2 (weight 2) = 90
    // Weighted Average: (80*1 + 90*2) / 3 = 260 / 3 = 86.67
    {
      teamId: 'team-a',
      teamName: 'Team Alpha',
      criteriaId: 'crit-1',
      score: 80,
      weight: 1,
    },
    {
      teamId: 'team-a',
      teamName: 'Team Alpha',
      criteriaId: 'crit-2',
      score: 90,
      weight: 2,
    },

    // Team B: Criteria 1 = 95, Criteria 2 = 95
    // Weighted Average: 95
    {
      teamId: 'team-b',
      teamName: 'Team Beta',
      criteriaId: 'crit-1',
      score: 95,
      weight: 1,
    },
    {
      teamId: 'team-b',
      teamName: 'Team Beta',
      criteriaId: 'crit-2',
      score: 95,
      weight: 2,
    },

    // Team C: Criteria 1 = 70, Criteria 2 = 70
    // Weighted Average: 70
    {
      teamId: 'team-c',
      teamName: 'Team Gamma',
      criteriaId: 'crit-1',
      score: 70,
      weight: 1,
    },
    {
      teamId: 'team-c',
      teamName: 'Team Gamma',
      criteriaId: 'crit-2',
      score: 70,
      weight: 2,
    },
  ];

  it('ranks teams in descending score order', () => {
    const leaderboard = calculateLeaderboard(sampleScores, 3);
    expect(leaderboard).toHaveLength(3);

    expect(leaderboard[0]!.teamName).toBe('Team Beta');
    expect(leaderboard[0]!.totalScore).toBe(95);
    expect(leaderboard[0]!.rank).toBe(1);

    expect(leaderboard[1]!.teamName).toBe('Team Alpha');
    expect(leaderboard[1]!.totalScore).toBe(86.67);
    expect(leaderboard[1]!.rank).toBe(2);

    expect(leaderboard[2]!.teamName).toBe('Team Gamma');
    expect(leaderboard[2]!.totalScore).toBe(70);
    expect(leaderboard[2]!.rank).toBe(3);
  });

  it('correctly tags winners based on winner_count = 1', () => {
    const leaderboard = calculateLeaderboard(sampleScores, 1);
    expect(leaderboard[0]!.isWinner).toBe(true);
    expect(leaderboard[1]!.isWinner).toBe(false);
    expect(leaderboard[2]!.isWinner).toBe(false);
  });

  it('correctly tags winners based on winner_count = 2', () => {
    const leaderboard = calculateLeaderboard(sampleScores, 2);
    expect(leaderboard[0]!.isWinner).toBe(true);
    expect(leaderboard[1]!.isWinner).toBe(true);
    expect(leaderboard[2]!.isWinner).toBe(false);
  });

  it('handles tied scores by assigning the same rank', () => {
    const tiedScores: RawTeamScore[] = [
      {
        teamId: 'team-1',
        teamName: 'Team One',
        criteriaId: 'crit-1',
        score: 90,
        weight: 1,
      },
      {
        teamId: 'team-2',
        teamName: 'Team Two',
        criteriaId: 'crit-1',
        score: 90,
        weight: 1,
      },
      {
        teamId: 'team-3',
        teamName: 'Team Three',
        criteriaId: 'crit-1',
        score: 80,
        weight: 1,
      },
    ];

    const leaderboard = calculateLeaderboard(tiedScores, 3);
    expect(leaderboard[0]!.rank).toBe(1);
    expect(leaderboard[1]!.rank).toBe(1);
    expect(leaderboard[2]!.rank).toBe(3);
  });

  it('correctly tags winners for winner_count = 5 and custom counts', () => {
    const multiTeams: RawTeamScore[] = Array.from({ length: 8 }, (_, i) => ({
      teamId: `team-${i + 1}`,
      teamName: `Team ${i + 1}`,
      criteriaId: 'crit-1',
      score: 100 - i * 5,
      weight: 1,
    }));

    const top5 = calculateLeaderboard(multiTeams, 5);
    expect(top5.filter((t) => t.isWinner)).toHaveLength(5);
    expect(top5[4]!.isWinner).toBe(true);
    expect(top5[5]!.isWinner).toBe(false);

    const top7 = calculateLeaderboard(multiTeams, 7);
    expect(top7.filter((t) => t.isWinner)).toHaveLength(7);
    expect(top7[6]!.isWinner).toBe(true);
    expect(top7[7]!.isWinner).toBe(false);
  });
});
