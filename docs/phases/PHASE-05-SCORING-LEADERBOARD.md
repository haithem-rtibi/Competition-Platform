# Phase 05: Multi-Criteria Scoring & Dynamic Leaderboard

---

## 1. Phase

- **Phase Number**: 05
- **Phase Name**: Multi-Criteria Scoring & Dynamic Leaderboard
- **Objective**: Build the flexible multi-criteria evaluation and scoring system in the Admin portal (`/admin/scores`), implement dynamic winner count and visibility configuration (`/admin/leaderboard`), and create the public dynamic leaderboard (`/leaderboard`) featuring an adaptive podium (1, 3, 5, or custom winners), ranking tables, and score breakdowns.

---

## 2. Dependencies

- **Previous Phases Required**: 
  - Phase 01 (Lean Foundation & Core Database Schema)
  - Phase 02 (Public Website, CMS & Leader Registration)
  - Phase 03 (Team Leader Portal & Submissions)
  - Phase 04 (Admin Dashboard & Team Management)
- **What This Phase Enables**: 
  - Enables judges and administrators to evaluate competition submissions across configurable criteria.
  - Enables public participants and attendees to view live or finalized competition results with medal podiums and rankings.

---

## 3. Scope

- **Evaluation Criteria Management (`apps/web/app/(admin)/admin/scores/criteria/page.tsx`)**:
  - CRUD interface for score criteria: Name (e.g. *Technical Excellence*, *Innovation*, *Presentation*), Description, Weight (multiplier), Max Score (e.g. 100), and Display Order.
  - Uniqueness constraint: criteria names must be unique within a competition.
- **Admin & Judge Scoring Matrix (`apps/web/app/(admin)/admin/scores/page.tsx`)**:
  - Matrix / grid evaluation view displaying confirmed teams and criteria.
  - Atomic score input dialog per team and criterion with numerical validation (`0 <= score <= max_score`).
  - Qualitative judge notes field per evaluation.
  - Score updates logged in `audit_logs` (`UPDATE_SCORE`).
  - Server-side atomic transaction ensuring idempotent score submission.
- **Leaderboard Settings (`apps/web/app/(admin)/admin/leaderboard/page.tsx`)**:
  - **Winner Count Selector**:
    - 1 winner (Single Champion)
    - 3 winners (Classic Podium: 🥇, 🥈, 🥉)
    - 5 winners (Top 5 Podium)
    - Custom number of winners (e.g., Top 10)
  - **Visibility Toggles**:
    - `leaderboard_enabled` (master toggle)
    - `public` visibility (whether anonymous visitors can view results)
    - `show_scores` (toggle raw/aggregate scores display)
    - `show_ranking` (toggle numerical rank badges)
    - `show_team_members` (toggle displaying participant names)
- **Public Dynamic Leaderboard (`apps/web/app/(public)/leaderboard/page.tsx`)**:
  - Adaptive visual podium:
    - Automatically adjusts layout based on `winner_count` (1 winner gets prominent centered gold pedestal; 3 winners get gold/silver/bronze pedestals; 5+ winners get expanded winner cards).
  - Rankings table displaying remaining teams, ranks, and team bios.
  - Detailed score breakdown drawer / table when `show_scores = true`.
  - Participant roster modal / badge when `show_team_members = true`.
  - Empty / disabled states: "Leaderboard is currently disabled" or "Evaluations in progress".

---

## 4. Out of Scope

- Rate limiting and advanced DDoS mitigation → Phase 06.
- Final Cloudflare deployment and E2E load testing → Phase 07.

---

## 5. Requirements

### 5.1 Functional Requirements
- Scoring must NEVER use a single hardcoded formula; it must support dynamic criteria with weights.
- The leaderboard must NEVER hardcode a "Top 3"; it must dynamically adapt to 1, 3, 5, or custom configured winners.
- Leaderboard visibility settings must be enforced on the backend (queries must omit scores if `show_scores = false`).
- A judge can evaluate a specific criterion for a team only once (enforced via database uniqueness).

### 5.2 Technical Requirements
- **TypeScript-first**: All scoring algorithms, ranking helpers, components, and server actions must use `.ts` or `.tsx`.
- The ranking calculation algorithm must reside in `@competition/core/src/leaderboard.ts` and handle weighted sums, tie-breaking, and winner slicing.
- Evaluator identity must be derived strictly from `auth.uid()`.

### 5.3 UI/UX Requirements
- Visually stunning, celebratory podium design for winners with tasteful medal indicators (🥇, 🥈, 🥉).
- Clear tabular ranking view with search filter for teams.
- Clear distinction between finalized scores and pending evaluations.

---

## 6. Database Specification

### 6.1 Database Operations
- Query and mutate `score_criteria` where `competition_id = :compId`.
- Upsert into `scores (team_id, criteria_id, judge_id, score, notes)`:
  - Enforced by `CONSTRAINT uq_team_criteria_judge UNIQUE (team_id, criteria_id, judge_id)`.
  - Check constraint: `CHECK (score >= 0)`.
- Write to `audit_logs` on score mutation.
- Fetch aggregate scores using a PostgreSQL view or query:
  ```sql
  SELECT 
      t.id AS team_id,
      t.name AS team_name,
      SUM(s.score * c.weight) / SUM(c.weight) AS weighted_average,
      COUNT(s.id) AS criteria_scored_count
  FROM teams t
  JOIN scores s ON s.team_id = t.id
  JOIN score_criteria c ON c.id = s.criteria_id
  WHERE t.competition_id = :compId AND t.status = 'confirmed'
  GROUP BY t.id, t.name
  ORDER BY weighted_average DESC;
  ```

---

## 7. Security Specification

- **Server-Side Authorization**: Only users with `competition_roles.role IN ('admin', 'judge')` can submit or edit scores.
- **Data Leak Prevention**: When `show_scores = false` or `leaderboard_enabled = false`, server components and route handlers do not query or return score values to public clients.
- **Audit Logging**: Every score change is recorded in `audit_logs` with `actor_id`, `team_id`, old score, and new score.

---

## 8. Implementation Details

### 8.1 Files to Create / Modify
- `packages/core/src/leaderboard.ts`: Ranking engine, weighted scoring algorithm, tie-breaking, and winner count formatters.
- `apps/web/app/(admin)/admin/scores/page.tsx`: Admin scoring matrix and evaluation interface.
- `apps/web/app/(admin)/admin/scores/criteria/page.tsx`: Evaluation criteria management CRUD.
- `apps/web/app/(admin)/admin/leaderboard/page.tsx`: Leaderboard configuration and winner count selector.
- `apps/web/app/(public)/leaderboard/page.tsx`: Public dynamic leaderboard with podium.
- `apps/web/lib/actions/scoring.ts`: Server Actions: `submitScoreAction`, `updateCriteriaAction`, `updateLeaderboardSettingsAction`.
- `apps/web/components/leaderboard/`:
  - `podium.tsx`: Adaptive visual podium (1, 3, 5, or custom winners).
  - `ranking-table.tsx`: Ranked teams table with search and pagination.
  - `score-breakdown.tsx`: Criteria score breakdown modal.
  - `scoring-matrix.tsx`: Interactive scoring table for admins/judges.

---

## 9. Testing Specification

### 9.1 Automated Tests
- `packages/core/test/leaderboard.test.ts`:
  - Verify weighted score calculation across multiple criteria with varying weights.
  - Verify tie-breaking logic when two teams have identical scores.
  - Verify winner slicing with `winner_count = 1`, `winner_count = 3`, `winner_count = 5`, and custom numbers.
- `apps/web/test/scoring-action.test.ts`:
  - Verify `submitScoreAction` rejects unauthorized callers, enforces score range boundaries, and logs audit entries.

---

## 10. Verification

Before marking Phase 05 complete, verify:
```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```
Manual checks:
- Create 3 criteria with different weights (e.g. 1.0, 2.0, 1.5) in `/admin/scores/criteria`.
- Submit scores for multiple teams; verify weighted totals calculate accurately.
- Set winner count to 1; open `/leaderboard` and verify a single champion pedestal is rendered.
- Set winner count to 3; verify 1st, 2nd, and 3rd place pedestals are rendered.
- Toggle `show_scores` off; verify raw numbers disappear from public view.
- Toggle `leaderboard_enabled` off; verify public view displays disabled empty state.

---

## 11. Definition of Done

- [ ] Multi-criteria evaluation allows creating criteria with weights and maximum scores.
- [ ] Scoring matrix allows judges and admins to submit and edit scores atomically.
- [ ] All score updates record audit log entries with old and new values.
- [ ] Winner count can be configured to 1, 3, 5, or custom numbers.
- [ ] Public leaderboard dynamically adapts podium display to configured winner count.
- [ ] Visibility toggles (scores, ranking, team members, master toggle) are enforced server-side.
- [ ] All code written in strict TypeScript (`.ts` / `.tsx`).
- [ ] All automated tests pass cleanly.

---

## 12. Completion Report Template

```markdown
### Phase 05 Completion Report
- **Status**: Complete / Incomplete
- **Artifacts Created**: [List pages, server actions, components]
- **Verification Results**:
  - `pnpm lint`: Pass / Fail
  - `pnpm typecheck`: Pass / Fail
  - `pnpm test`: Pass / Fail
  - `pnpm build`: Pass / Fail
- **Features Verified**:
  - Multi-criteria weighted scoring: Pass / Fail
  - Winner count selector (1, 3, 5, custom): Pass / Fail
  - Adaptive public podium: Pass / Fail
  - Score visibility enforcement: Pass / Fail
  - Audit logging of evaluations: Pass / Fail
- **Deviations / Blockers**: None
- **Next Step**: Await user command to proceed to Phase 06.
```
