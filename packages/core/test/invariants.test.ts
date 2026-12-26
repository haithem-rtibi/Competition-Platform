import { describe, it, expect } from 'vitest';
import {
  checkTeamCapacity,
  checkCompetitionTeamCapacity,
  checkMemberMoveValidity,
  isRegistrationOpen,
  isSubmissionOpen,
  InvariantViolationError,
} from '../src/invariants';

describe('Invariants & Capacity Checks', () => {
  it('allows adding a member when current count is below limit', () => {
    expect(() => checkTeamCapacity(4, 5)).not.toThrow();
  });

  it('throws an InvariantViolationError when adding a member to a full team', () => {
    expect(() => checkTeamCapacity(5, 5)).toThrowError(InvariantViolationError);
    expect(() => checkTeamCapacity(6, 5)).toThrowError('Team is full');
  });

  it('throws when competition reaches max teams capacity', () => {
    expect(() => checkCompetitionTeamCapacity(20, 20)).toThrowError(
      'Competition has reached maximum team capacity'
    );
  });

  it('rejects member transfer when source equals destination', () => {
    expect(() =>
      checkMemberMoveValidity('team-1', 'team-1', 2, 5)
    ).toThrowError('Source and destination teams must be different');
  });

  it('rejects member transfer when destination team is full', () => {
    expect(() =>
      checkMemberMoveValidity('team-1', 'team-2', 5, 5)
    ).toThrowError('Team is full');
  });

  it('evaluates registration open status accurately with deadlines', () => {
    const futureDate = new Date(Date.now() + 1000 * 60 * 60).toISOString();
    const pastDate = new Date(Date.now() - 1000 * 60 * 60).toISOString();

    expect(isRegistrationOpen('open', futureDate)).toBe(true);
    expect(isRegistrationOpen('open', pastDate)).toBe(false);
    expect(isRegistrationOpen('closed', futureDate)).toBe(false);
    expect(isRegistrationOpen('scheduled', futureDate)).toBe(false);
  });

  it('evaluates submission deadline boundary accurately', () => {
    const futureDate = new Date(Date.now() + 1000 * 60 * 60).toISOString();
    const pastDate = new Date(Date.now() - 1000 * 60 * 60).toISOString();

    expect(isSubmissionOpen(futureDate)).toBe(true);
    expect(isSubmissionOpen(pastDate)).toBe(false);
    expect(isSubmissionOpen(null)).toBe(true);
  });
});
