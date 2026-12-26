import type {
  RegistrationStatus,
  TeamStatus,
  CompetitionRoleType,
  AnnouncementPriority,
  SubmissionFieldType,
  ReviewMode,
  EvaluationAssignmentStatus,
} from '../constants';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface Competition {
  id: string;
  orgId: string;
  name: string;
  slug: string;
  description: string | null;
  status: 'draft' | 'active' | 'archived';
  createdAt: string;
}

export interface BrandColors {
  primary?: string;
  secondary?: string;
  accent?: string;
  background?: string;
}

export interface LogosConfig {
  light?: string;
  dark?: string;
  svg?: string;
  favicon?: string;
}

export interface CompetitionSettings {
  competitionId: string;
  maxTeams: number;
  maxMembersPerTeam: number;
  registrationStatus: RegistrationStatus;
  registrationDeadline: string | null;
  registrationTimezone: string;
  submissionDeadline: string | null;
  submissionTimezone: string;
  leaderboardEnabled: boolean;
  winnerCount: number;
  showScores: boolean;
  showRanking: boolean;
  showTeamMembers: boolean;
  publicTeamsEnabled: boolean;
  rulesEnabled: boolean;
  announcementsEnabled: boolean;
  maintenanceMode: boolean;
  brandColors: BrandColors;
  logos: LogosConfig;
  captchaEnabled: boolean;
  captchaSiteKey: string | null;
  reviewMode: ReviewMode;
  requiredReviewsPerTeam: number;
  claimLockMinutes: number;
  blindReviewing: boolean;
  allowJudgeClaiming: boolean;
}

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface CompetitionRole {
  id: string;
  competitionId: string;
  userId: string;
  role: CompetitionRoleType;
  createdAt: string;
}

export interface Team {
  id: string;
  competitionId: string;
  name: string;
  leaderId: string;
  status: TeamStatus;
  createdAt: string;
}

/**
 * Normal team members are pure database records.
 * They do NOT possess accounts in auth.users, passwords, or login access.
 */
export interface TeamMember {
  id: string;
  teamId: string;
  fullName: string;
  email: string | null;
  roleTitle: string | null;
  isLeader?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RegistrationAttemptStatus =
  | 'initiated'
  | 'auth_created'
  | 'provisioned'
  | 'failed'
  | 'compensated'
  | 'compensation_failed';

export interface RegistrationAttempt {
  id: string;
  competitionId: string;
  email: string;
  userId: string | null;
  teamName: string;
  status: RegistrationAttemptStatus;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionField {
  id: string;
  competitionId: string;
  name: string;
  label: string;
  fieldType: SubmissionFieldType;
  required: boolean;
  displayOrder: number;
}

export interface Submission {
  id: string;
  teamId: string;
  competitionId: string;
  githubUrl: string;
  documentationPath: string;
  customFields: Record<string, unknown>;
  submittedAt: string;
}

export interface ScoreCriteria {
  id: string;
  competitionId: string;
  name: string;
  description: string | null;
  weight: number;
  maxScore: number;
  displayOrder: number;
}

export interface Score {
  id: string;
  teamId: string;
  criteriaId: string;
  judgeId: string;
  score: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EvaluationAssignment {
  id: string;
  competitionId: string;
  teamId: string;
  judgeId: string;
  status: EvaluationAssignmentStatus;
  claimedAt: string;
  completedAt: string | null;
  expiresAt: string | null;
  feedback: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Rule {
  id: string;
  competitionId: string;
  title: string;
  content: string;
  displayOrder: number;
  published: boolean;
  createdAt: string;
}

export interface Announcement {
  id: string;
  competitionId: string;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  published: boolean;
  publishDate: string;
  createdAt: string;
}

export interface CmsPage {
  id: string;
  competitionId: string;
  pageKey: string;
  content: Record<string, unknown>;
  updatedAt: string;
}

export interface CmsPrizeItem {
  id?: string;
  rank: number;
  title: string;
  reward: string;
  description: string;
}

export interface CmsTimelineItem {
  id?: string;
  phase: string;
  title: string;
  date: string;
  description: string;
}

export interface CmsFaqItem {
  id?: string;
  question: string;
  answer: string;
}

export interface CmsLandingContent {
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  ctaPrimaryText?: string;
  ctaSecondaryText?: string;
  aboutBadge?: string;
  aboutSectionTitle?: string;
  aboutSectionBody?: string;
  prizesBadge?: string;
  prizesTitle?: string;
  prizesSubtitle?: string;
  timelineBadge?: string;
  timelineTitle?: string;
  timelineSubtitle?: string;
  committeeBadge?: string;
  committeeTitle?: string;
  committeeSubtitle?: string;
  announcementsBadge?: string;
  announcementsTitle?: string;
  rulesBadge?: string;
  rulesTitle?: string;
  faqBadge?: string;
  faqTitle?: string;
  faqSubtitle?: string;
  ctaSectionTitle?: string;
  ctaSectionBody?: string;
  footerDescription?: string;
  footerText?: string;
  prizes?: CmsPrizeItem[];
  timeline?: CmsTimelineItem[];
  faqs?: CmsFaqItem[];
  showPrizes?: boolean;
  showTimeline?: boolean;
  showFaq?: boolean;
  showOrganizers?: boolean;
  [key: string]: unknown;
}

export interface CompetitionOrganizer {
  id: string;
  competitionId: string;
  firstName: string;
  lastName: string;
  roleTitle: string;
  email: string | null;
  photoUrl: string | null;
  bioMarkdown: string | null;
  displayOrder: number;
  published: boolean;
  createdAt: string;
}

export interface FeatureFlag {
  id: string;
  competitionId: string;
  key: string;
  enabled: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  competitionId: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  teamId: string;
  teamName: string;
  totalScore: number;
  criteriaScores: Record<string, number>;
  members?: Array<{ fullName: string; roleTitle: string | null }>;
  isWinner: boolean;
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

