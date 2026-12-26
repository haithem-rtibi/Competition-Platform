import type { RegistrationStatus } from './constants';

export class InvariantViolationError extends Error {
  constructor(message: string, public readonly code: string = 'INVARIANT_VIOLATION') {
    super(message);
    this.name = 'InvariantViolationError';
  }
}

/**
 * Validates that adding a member to a team will not exceed max_members_per_team.
 * goal.md §22, §64
 */
export function checkTeamCapacity(
  currentMemberCount: number,
  maxMembersPerTeam: number
): void {
  if (currentMemberCount >= maxMembersPerTeam) {
    throw new InvariantViolationError(
      `Team is full. Maximum allowed members: ${maxMembersPerTeam}`,
      'TEAM_CAPACITY_EXCEEDED'
    );
  }
}

/**
 * Validates that registering a new team will not exceed max_teams.
 * goal.md §6, §63
 */
export function checkCompetitionTeamCapacity(
  currentTeamCount: number,
  maxTeams: number
): void {
  if (currentTeamCount >= maxTeams) {
    throw new InvariantViolationError(
      `Competition has reached maximum team capacity: ${maxTeams}`,
      'COMPETITION_CAPACITY_EXCEEDED'
    );
  }
}

/**
 * Validates moving a member between two teams.
 * Rejects if source == destination or destination is full.
 */
export function checkMemberMoveValidity(
  sourceTeamId: string,
  destinationTeamId: string,
  destinationMemberCount: number,
  maxMembersPerTeam: number
): void {
  if (sourceTeamId === destinationTeamId) {
    throw new InvariantViolationError(
      'Source and destination teams must be different',
      'SAME_TEAM_TRANSFER'
    );
  }
  checkTeamCapacity(destinationMemberCount, maxMembersPerTeam);
}

/**
 * Checks if registration is currently open based on status and canonical UTC deadline.
 * goal.md §29, §31
 */
export function isRegistrationOpen(
  status: RegistrationStatus,
  deadlineUtcIso: string | null,
  nowDate: Date = new Date()
): boolean {
  if (status !== 'open') {
    return false;
  }
  if (!deadlineUtcIso) {
    return true;
  }
  const deadline = new Date(deadlineUtcIso);
  return nowDate.getTime() <= deadline.getTime();
}

/**
 * Checks if project submission is open based on canonical UTC deadline.
 * goal.md §32
 */
export function isSubmissionOpen(
  deadlineUtcIso: string | null,
  nowDate: Date = new Date()
): boolean {
  if (!deadlineUtcIso) {
    return true;
  }
  const deadline = new Date(deadlineUtcIso);
  return nowDate.getTime() <= deadline.getTime();
}
