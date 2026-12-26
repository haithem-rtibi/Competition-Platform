/**
 * Feature Flags System (goal.md §48)
 * Lightweight feature registry enforcing feature status server-side and client-side.
 */

export const FEATURE_FLAGS = [
  'registration',
  'teamEditing',
  'leaderboard',
  'rules',
  'announcements',
  'githubSubmission',
  'documentSubmission',
  'captcha',
  'publicTeams',
] as const;

export type FeatureFlagKey = (typeof FEATURE_FLAGS)[number];

export type FeatureFlagsMap = Record<FeatureFlagKey, boolean>;

export const DEFAULT_FEATURE_FLAGS: FeatureFlagsMap = {
  registration: true,
  teamEditing: true,
  leaderboard: true,
  rules: true,
  announcements: true,
  githubSubmission: true,
  documentSubmission: true,
  captcha: false,
  publicTeams: true,
};

/**
 * Evaluates whether a feature is enabled given the current configuration.
 */
export function isFeatureEnabled(
  flag: FeatureFlagKey,
  flags?: Partial<FeatureFlagsMap>
): boolean {
  if (!flags) {
    return DEFAULT_FEATURE_FLAGS[flag];
  }
  return flags[flag] ?? DEFAULT_FEATURE_FLAGS[flag];
}
