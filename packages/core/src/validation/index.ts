import { z } from 'zod';
import {
  REGISTRATION_STATUSES,
  ANNOUNCEMENT_PRIORITIES,
  SUBMISSION_FIELD_TYPES,
  DEFAULT_MAX_TEAMS,
  DEFAULT_MAX_MEMBERS_PER_TEAM,
  REVIEW_MODES,
} from '../constants';

/**
 * Strict GitHub URL regex
 * Accepts https://github.com/owner/repo or https://github.com/owner/repo/
 */
export const GITHUB_REPO_REGEX =
  /^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/?$/;

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const leaderRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  teamName: z.string().trim().min(2, 'Team name must be at least 2 characters').max(60),
  turnstileToken: z.string().optional(),
});
export type LeaderRegistrationInput = z.infer<typeof leaderRegistrationSchema>;

export const createTeamSchema = z.object({
  name: z.string().trim().min(2, 'Team name must be at least 2 characters').max(60),
});
export type CreateTeamInput = z.infer<typeof createTeamSchema>;

export const addMemberSchema = z.object({
  teamId: z.string().uuid('Invalid team ID'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').optional().nullable(),
  roleTitle: z.string().trim().max(60).optional().nullable(),
});
export type AddMemberInput = z.infer<typeof addMemberSchema>;

export const updateMemberSchema = z.object({
  memberId: z.string().uuid('Invalid member ID'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').optional().nullable(),
  roleTitle: z.string().trim().max(60).optional().nullable(),
});
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

export const moveMemberSchema = z.object({
  memberId: z.string().uuid('Invalid member ID'),
  sourceTeamId: z.string().uuid('Invalid source team ID'),
  destinationTeamId: z.string().uuid('Invalid destination team ID'),
});
export type MoveMemberInput = z.infer<typeof moveMemberSchema>;

export const submissionSchema = z.object({
  teamId: z.string().uuid('Invalid team ID'),
  githubUrl: z
    .string()
    .trim()
    .url('Must be a valid URL')
    .regex(GITHUB_REPO_REGEX, 'Must be a valid GitHub repository URL (e.g. https://github.com/owner/repo)'),
  documentationPath: z.string().trim().min(1, 'Documentation file path is required'),
  customFields: z.record(z.unknown()).default({}),
});
export type SubmissionInput = z.infer<typeof submissionSchema>;

export const scoreCriteriaSchema = z.object({
  name: z.string().trim().min(2, 'Criteria name must be at least 2 characters').max(80),
  description: z.string().trim().max(500).optional().nullable(),
  weight: z.number().positive('Weight must be positive').default(1.0),
  maxScore: z.number().positive('Max score must be positive').default(100.0),
  displayOrder: z.number().int().default(0),
});
export type ScoreCriteriaInput = z.infer<typeof scoreCriteriaSchema>;

export const submitScoreSchema = z.object({
  teamId: z.string().uuid('Invalid team ID'),
  criteriaId: z.string().uuid('Invalid criteria ID'),
  score: z.number().min(0, 'Score cannot be negative'),
  notes: z.string().trim().max(1000).optional().nullable(),
});
export type SubmitScoreInput = z.infer<typeof submitScoreSchema>;

export const ruleSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(150),
  content: z.string().trim().min(5, 'Content must be at least 5 characters'),
  displayOrder: z.number().int().default(0),
  published: z.boolean().default(true),
});
export type RuleInput = z.infer<typeof ruleSchema>;

export const announcementSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(150),
  content: z.string().trim().min(5, 'Content must be at least 5 characters'),
  priority: z.enum(ANNOUNCEMENT_PRIORITIES).default('normal'),
  published: z.boolean().default(true),
  publishDate: z.string().datetime().optional(),
});
export type AnnouncementInput = z.infer<typeof announcementSchema>;

export const competitionSettingsUpdateSchema = z.object({
  maxTeams: z.number().int().positive().default(DEFAULT_MAX_TEAMS),
  maxMembersPerTeam: z.number().int().positive().default(DEFAULT_MAX_MEMBERS_PER_TEAM),
  registrationStatus: z.enum(REGISTRATION_STATUSES).default('closed'),
  registrationDeadline: z.string().datetime().nullable(),
  registrationTimezone: z.string().default('Africa/Tunis'),
  submissionDeadline: z.string().datetime().nullable(),
  submissionTimezone: z.string().default('Africa/Tunis'),
  leaderboardEnabled: z.boolean().default(true),
  winnerCount: z.number().int().positive().default(3),
  showScores: z.boolean().default(true),
  showRanking: z.boolean().default(true),
  showTeamMembers: z.boolean().default(true),
  publicTeamsEnabled: z.boolean().default(true),
  rulesEnabled: z.boolean().default(true),
  announcementsEnabled: z.boolean().default(true),
  maintenanceMode: z.boolean().default(false),
  captchaEnabled: z.boolean().default(false),
  captchaSiteKey: z.string().nullable(),
  reviewMode: z.enum(REVIEW_MODES).default('quota_consensus'),
  requiredReviewsPerTeam: z.number().int().min(1).default(2),
  claimLockMinutes: z.number().int().min(5).default(60),
  blindReviewing: z.boolean().default(false),
  allowJudgeClaiming: z.boolean().default(true),
});
export type CompetitionSettingsUpdateInput = z.infer<
  typeof competitionSettingsUpdateSchema
>;

export const createJudgeSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});
export type CreateJudgeInput = z.infer<typeof createJudgeSchema>;

export const reviewSettingsSchema = z.object({
  reviewMode: z.enum(REVIEW_MODES).default('quota_consensus'),
  requiredReviewsPerTeam: z.number().int().min(1).default(2),
  claimLockMinutes: z.number().int().min(5).default(60),
  blindReviewing: z.boolean().default(false),
  allowJudgeClaiming: z.boolean().default(true),
});
export type ReviewSettingsInput = z.infer<typeof reviewSettingsSchema>;

export const submitEvaluationSchema = z.object({
  teamId: z.string().uuid('Invalid team ID'),
  scores: z.array(
    z.object({
      criteriaId: z.string().uuid('Invalid criteria ID'),
      score: z.number().min(0, 'Score cannot be negative'),
      notes: z.string().trim().max(1000).optional().nullable(),
    })
  ),
  feedback: z.string().trim().max(3000).optional().nullable(),
});
export type SubmitEvaluationInput = z.infer<typeof submitEvaluationSchema>;

