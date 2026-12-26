import { describe, it, expect } from 'vitest';

interface MockTeam {
  id: string;
  name: string;
  status: 'pending' | 'confirmed' | 'rejected';
  members: Array<{ id: string; fullName: string; email?: string | null }>;
}

/**
 * Capacity validation helper mirroring TeamBoard / TeamColumn logic.
 */
function canAcceptDrop(
  targetTeam: MockTeam,
  sourceTeamId: string,
  maxMembersPerTeam: number
): { allowed: boolean; reason?: string } {
  // If dropped back onto its own team, no change / not an error
  if (targetTeam.id === sourceTeamId) {
    return { allowed: false, reason: 'Source and destination are identical' };
  }

  // Check capacity
  if (targetTeam.members.length >= maxMembersPerTeam) {
    return {
      allowed: false,
      reason: `Target team is full (${targetTeam.members.length}/${maxMembersPerTeam})`,
    };
  }

  // Check target team status
  if (targetTeam.status === 'rejected') {
    return { allowed: false, reason: 'Cannot transfer to a rejected team' };
  }

  return { allowed: true };
}

describe('Drag-and-Drop Team Board Capacity Rules', () => {
  const maxMembers = 5;

  const fullTeam: MockTeam = {
    id: 'team-full',
    name: 'Team Omega',
    status: 'confirmed',
    members: [
      { id: 'm1', fullName: 'Alice' },
      { id: 'm2', fullName: 'Bob' },
      { id: 'm3', fullName: 'Charlie' },
      { id: 'm4', fullName: 'David' },
      { id: 'm5', fullName: 'Eve' },
    ],
  };

  const availableTeam: MockTeam = {
    id: 'team-available',
    name: 'Team Beta',
    status: 'confirmed',
    members: [
      { id: 'm6', fullName: 'Frank' },
      { id: 'm7', fullName: 'Grace' },
    ],
  };

  const rejectedTeam: MockTeam = {
    id: 'team-rejected',
    name: 'Team Gamma',
    status: 'rejected',
    members: [{ id: 'm8', fullName: 'Heidi' }],
  };

  it('rejects drop onto a full team (5/5 members)', () => {
    const result = canAcceptDrop(fullTeam, 'team-available', maxMembers);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('Target team is full');
  });

  it('allows drop onto a team with available capacity (2/5 members)', () => {
    const result = canAcceptDrop(availableTeam, 'team-full', maxMembers);
    expect(result.allowed).toBe(true);
  });

  it('rejects drop back onto the source team', () => {
    const result = canAcceptDrop(availableTeam, 'team-available', maxMembers);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('identical');
  });

  it('rejects drop onto a rejected team', () => {
    const result = canAcceptDrop(rejectedTeam, 'team-available', maxMembers);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('rejected team');
  });

  describe('Search & Filter Predicates', () => {
    const sampleTeams: MockTeam[] = [fullTeam, availableTeam, rejectedTeam];

    it('filters teams by full capacity', () => {
      const full = sampleTeams.filter((t) => t.members.length >= maxMembers);
      expect(full.length).toBe(1);
      expect(full[0].id).toBe('team-full');
    });

    it('filters teams by available capacity', () => {
      const available = sampleTeams.filter((t) => t.members.length < maxMembers);
      expect(available.length).toBe(2);
    });

    it('filters teams by search query matching member name', () => {
      const query = 'david';
      const matched = sampleTeams.filter((t) =>
        t.members.some((m) => m.fullName.toLowerCase().includes(query))
      );
      expect(matched.length).toBe(1);
      expect(matched[0].name).toBe('Team Omega');
    });

    it('filters teams by search query matching team name', () => {
      const query = 'beta';
      const matched = sampleTeams.filter((t) =>
        t.name.toLowerCase().includes(query)
      );
      expect(matched.length).toBe(1);
      expect(matched[0].id).toBe('team-available');
    });
  });
});
