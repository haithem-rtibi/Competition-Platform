import { describe, it, expect } from 'vitest';
import {
  leaderRegistrationSchema,
  submissionSchema,
  scoreCriteriaSchema,
  GITHUB_REPO_REGEX,
} from '../src/validation/index';

describe('Validation Schemas', () => {
  describe('GitHub Repository URL Validation', () => {
    it('accepts valid GitHub repository URLs', () => {
      expect(GITHUB_REPO_REGEX.test('https://github.com/facebook/react')).toBe(true);
      expect(GITHUB_REPO_REGEX.test('https://github.com/vercel/next.js')).toBe(true);
      expect(GITHUB_REPO_REGEX.test('https://github.com/my-org/my_repo-123/')).toBe(true);
    });

    it('rejects invalid or malicious repository URLs', () => {
      expect(GITHUB_REPO_REGEX.test('http://github.com/facebook/react')).toBe(false); // http not https
      expect(GITHUB_REPO_REGEX.test('https://gitlab.com/facebook/react')).toBe(false);
      expect(GITHUB_REPO_REGEX.test('https://github.com/facebook')).toBe(false); // no repo name
      expect(GITHUB_REPO_REGEX.test('https://github.com/facebook/react/issues')).toBe(false);
      expect(GITHUB_REPO_REGEX.test('javascript:alert(1)')).toBe(false);
    });
  });

  describe('Leader Registration Schema', () => {
    it('validates a correct registration payload', () => {
      const result = leaderRegistrationSchema.safeParse({
        fullName: 'Jane Doe',
        email: 'jane@university.edu',
        password: 'securePassword123',
        teamName: 'Cyber Pioneers',
      });
      expect(result.success).toBe(true);
    });

    it('rejects short passwords (< 8 chars)', () => {
      const result = leaderRegistrationSchema.safeParse({
        fullName: 'Jane Doe',
        email: 'jane@university.edu',
        password: 'short',
        teamName: 'Cyber Pioneers',
      });
      expect(result.success).toBe(false);
    });

    it('rejects invalid email formats', () => {
      const result = leaderRegistrationSchema.safeParse({
        fullName: 'Jane Doe',
        email: 'not-an-email',
        password: 'securePassword123',
        teamName: 'Cyber Pioneers',
      });
      expect(result.success).toBe(false);
    });

    it('rejects short or empty full names (< 2 chars)', () => {
      const emptyResult = leaderRegistrationSchema.safeParse({
        fullName: ' ',
        email: 'jane@university.edu',
        password: 'securePassword123',
        teamName: 'Cyber Pioneers',
      });
      expect(emptyResult.success).toBe(false);

      const singleCharResult = leaderRegistrationSchema.safeParse({
        fullName: 'J',
        email: 'jane@university.edu',
        password: 'securePassword123',
        teamName: 'Cyber Pioneers',
      });
      expect(singleCharResult.success).toBe(false);
    });

    it('rejects short or empty team names (< 2 chars)', () => {
      const emptyResult = leaderRegistrationSchema.safeParse({
        fullName: 'Jane Doe',
        email: 'jane@university.edu',
        password: 'securePassword123',
        teamName: '',
      });
      expect(emptyResult.success).toBe(false);

      const singleCharResult = leaderRegistrationSchema.safeParse({
        fullName: 'Jane Doe',
        email: 'jane@university.edu',
        password: 'securePassword123',
        teamName: 'A',
      });
      expect(singleCharResult.success).toBe(false);
    });
  });

  describe('Submission Schema', () => {
    it('validates a complete submission payload', () => {
      const result = submissionSchema.safeParse({
        teamId: '123e4567-e89b-12d3-a456-426614174000',
        githubUrl: 'https://github.com/team-alpha/final-project',
        documentationPath: 'submissions/123/doc.md',
        customFields: { demoUrl: 'https://demo.example.com' },
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid team UUID', () => {
      const result = submissionSchema.safeParse({
        teamId: 'not-a-uuid',
        githubUrl: 'https://github.com/team-alpha/final-project',
        documentationPath: 'submissions/123/doc.md',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('Score Criteria Schema', () => {
    it('validates correct criteria and defaults', () => {
      const result = scoreCriteriaSchema.safeParse({
        name: 'Technical Depth',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.weight).toBe(1.0);
        expect(result.data.maxScore).toBe(100.0);
      }
    });

    it('rejects non-positive weights', () => {
      const result = scoreCriteriaSchema.safeParse({
        name: 'Technical Depth',
        weight: 0,
      });
      expect(result.success).toBe(false);
    });
  });
});
