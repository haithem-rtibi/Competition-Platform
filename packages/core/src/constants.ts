/**
 * Default Competition Limits & System Constants
 * Derived from goal.md §6 and §33
 */
export const DEFAULT_MAX_TEAMS = 20;
export const DEFAULT_MAX_MEMBERS_PER_TEAM = 5;
export const DEFAULT_MAX_PARTICIPANTS = DEFAULT_MAX_TEAMS * DEFAULT_MAX_MEMBERS_PER_TEAM; // 100
export const DEFAULT_TIMEZONE = 'Africa/Tunis';
export const DEFAULT_WINNER_COUNT = 3;

/**
 * File upload security limits (goal.md §36)
 */
export const MAX_DOCUMENTATION_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const ALLOWED_DOCUMENTATION_EXTENSIONS = ['.md'] as const;
export const ALLOWED_DOCUMENTATION_MIME_TYPES = [
  'text/markdown',
  'text/plain',
  'application/octet-stream',
] as const;

/**
 * Registration status enum values
 */
export const REGISTRATION_STATUSES = ['closed', 'open', 'scheduled'] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

/**
 * Team status enum values
 */
export const TEAM_STATUSES = ['pending', 'confirmed', 'rejected', 'disabled'] as const;
export type TeamStatus = (typeof TEAM_STATUSES)[number];

/**
 * Competition roles enum values
 */
export const COMPETITION_ROLES = ['admin', 'judge', 'leader'] as const;
export type CompetitionRoleType = (typeof COMPETITION_ROLES)[number];

/**
 * Announcement priorities
 */
export const ANNOUNCEMENT_PRIORITIES = ['normal', 'urgent'] as const;
export type AnnouncementPriority = (typeof ANNOUNCEMENT_PRIORITIES)[number];

/**
 * Submission field types
 */
export const SUBMISSION_FIELD_TYPES = ['url', 'text', 'textarea', 'file'] as const;
export type SubmissionFieldType = (typeof SUBMISSION_FIELD_TYPES)[number];

/**
 * Review modes for judging & consensus
 */
export const REVIEW_MODES = ['quota_consensus', 'exclusive_claim', 'open_review'] as const;
export type ReviewMode = (typeof REVIEW_MODES)[number];

/**
 * Evaluation assignment statuses
 */
export const EVALUATION_ASSIGNMENT_STATUSES = ['claimed', 'completed', 'released'] as const;
export type EvaluationAssignmentStatus = (typeof EVALUATION_ASSIGNMENT_STATUSES)[number];

