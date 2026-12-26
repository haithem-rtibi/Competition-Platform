# Phase 03: Team Leader Portal & Submissions

---

## 1. Phase

- **Phase Number**: 03
- **Phase Name**: Team Leader Portal & Submissions
- **Objective**: Build the authenticated Team Leader portal (`/leader`), including the team status overview, team member management (database records only, without authentication accounts) with atomic capacity limits, and project submission (GitHub repository validation, Markdown documentation upload to private Supabase Storage, dynamic submission fields, and server-side deadline enforcement).

---

## 2. Dependencies

- **Previous Phases Required**: 
  - Phase 01 (Lean Foundation & Core Database Schema)
  - Phase 02 (Public Website, CMS & Leader Registration)
- **What This Phase Enables**: 
  - Enables team leaders to build their teams and submit competition deliverables.
  - Enables Phase 04 (Admin Board & Management) and Phase 05 (Scoring & Leaderboard) by populating active teams, members, and project submissions.

---

## 3. Scope

- **Leader Portal Layout & Navigation (`apps/web/app/(leader)/layout.tsx`)**:
  - Authenticated layout with leader navigation bar (Overview, My Team, Project Submission, Rules, Logout).
  - Server-side authentication guard: verifies user is logged in and has an active team in `teams`.
- **Leader Dashboard Overview (`apps/web/app/(leader)/leader/page.tsx`)**:
  - Team status card with real-time status badge:
    - `Pending Confirmation` (with explanatory banner)
    - `Confirmed`
    - `Rejected` (with contact prompt)
  - Competition submission deadline live countdown.
  - Broadcast announcements feed for participants.
- **Team Member Management (`apps/web/app/(leader)/leader/team/page.tsx`)**:
  - Team roster display showing leader and members with roles.
  - Capacity indicator pill: e.g. `3 / 5 members` (highlighting `FULL` when at capacity).
  - Add Member Dialog: inputs for `fullName`, `email`, `roleTitle`.
    - Disabled if `members.length >= max_members_per_team`.
    - Enforced on backend via atomic RPC `fn_add_team_member`.
    - **CRITICAL**: Normal team members are database records ONLY. No `auth.users` accounts or passwords created.
  - Edit Member Dialog: update member name or role title.
  - Remove Member Dialog: destructive confirmation dialog with warning.
- **Project Submission System (`apps/web/app/(leader)/leader/submission/page.tsx`)**:
  - GitHub Repository URL input with strict format validation regex (`https://github.com/[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+`).
  - Markdown Documentation File Uploader:
    - Client-side validation: `.md` file extension, `text/markdown` / `text/plain` MIME type, maximum 5MB size limit.
    - Upload to private Supabase Storage bucket `submissions` under team path `submissions/<team_id>/documentation.md`.
    - In-browser markdown preview tab.
  - Dynamic Custom Submission Fields: rendered dynamically based on `submission_fields` (URL, Text, Textarea, File).
  - Server-side submission deadline enforcement: checks `NOW() <= submission_deadline` in UTC.
  - Re-submission / editing allowed up to the exact deadline.
- **Leader Rules Reference (`apps/web/app/(leader)/leader/rules/page.tsx`)**:
  - Searchable rules viewer for quick access during the competition.

---

## 4. Out of Scope

- Admin team management, drag-and-drop member moving, and registration approvals → Phase 04.
- Project scoring by judges/admins and leaderboard calculation → Phase 05.
- Global rate limiting middleware → Phase 06.

---

## 5. Requirements

### 5.1 Functional Requirements
- Normal team members must NEVER have authentication accounts, passwords, or login capabilities.
- The leader must be prevented from adding members beyond `competition_settings.max_members_per_team`.
- Submissions must be strictly rejected after `competition_settings.submission_deadline`.
- A leader must not be able to view or edit any team other than their own.
- Project documentation files must be uploaded securely to private Supabase Storage.

### 5.2 Technical Requirements
- **TypeScript-first**: All components, server actions, and hooks must use `.ts` or `.tsx`.
- Server Actions must derive the leader identity strictly from `auth.uid()` via Supabase server client.
- Storage operations must use authenticated Supabase clients respecting Storage RLS policies.
- Form inputs must be validated with Zod schemas from `@competition/core`.

### 5.3 UI/UX Requirements
- Mobile-optimized layout for team leaders managing their team on phones or tablets.
- Instant optimistic feedback for member operations with error rollback.
- Clear empty states: "No members added yet", "No submission uploaded yet".
- Markdown preview rendering with syntax-highlighted code blocks.

---

## 6. Database & Storage Specification

### 6.1 Database Operations
- Query `teams WHERE leader_id = auth.uid()` to fetch team context.
- Query `team_members WHERE team_id = :teamId` ordered by `created_at ASC`.
- Invoke `fn_add_team_member(p_team_id, p_full_name, p_email, p_role_title)`:
  - Verifies caller `auth.uid() == teams.leader_id`.
  - Verifies team capacity under `FOR UPDATE` lock.
- Query `submission_fields WHERE competition_id = :compId` ordered by `display_order ASC`.
- Upsert into `submissions (team_id, competition_id, github_url, documentation_path, custom_fields)`.

### 6.2 Storage Security
- Supabase Storage bucket `submissions` (Private).
- Object path structure: `submissions/<team_id>/<filename>`.
- Storage RLS: Leader can upload and read objects only if `(storage.foldername(name))[1] == team_id` and `team.leader_id == auth.uid()`.

---

## 7. Security Specification

- **Server-Side Authorization**: The leader's `team_id` is derived from database relationships, never trusted from client inputs.
- **IDOR Protection**: Leaders attempting to modify members of another team are blocked by both RLS and server action authorization checks.
- **Deadline Tampering Immunity**: Client clocks are ignored; submission deadlines are compared against PostgreSQL `NOW()` in UTC.
- **Upload Validation**: File extension (`.md`), MIME type, and size (< 5MB) are verified before and during upload.

---

## 8. Implementation Details

### 8.1 Files to Create / Modify
- `apps/web/app/(leader)/layout.tsx`: Leader navigation layout and auth guard.
- `apps/web/app/(leader)/leader/page.tsx`: Leader status overview and countdown.
- `apps/web/app/(leader)/leader/team/page.tsx`: Team member management page.
- `apps/web/app/(leader)/leader/submission/page.tsx`: Project submission and markdown preview page.
- `apps/web/app/(leader)/leader/rules/page.tsx`: Leader rules quick reference.
- `apps/web/lib/actions/team.ts`: Server Actions: `addMemberAction`, `removeMemberAction`, `updateMemberAction`.
- `apps/web/lib/actions/submission.ts`: Server Action: `submitProjectAction`.
- `apps/web/components/leader/`:
  - `member-list.tsx`: Member cards and capacity indicator.
  - `add-member-dialog.tsx`: Add member modal form.
  - `remove-member-dialog.tsx`: Destructive confirmation dialog.
  - `submission-form.tsx`: GitHub URL and dynamic fields form.
  - `markdown-uploader.tsx`: File upload component with drag-and-drop and progress bar.
  - `markdown-preview.tsx`: Safe markdown renderer component.

---

## 9. Testing Specification

### 9.1 Automated Tests
- `apps/web/test/team-actions.test.ts`: Verify `addMemberAction` rejects additions when team is full, verifies caller is leader, and prevents adding duplicate emails.
- `apps/web/test/submission-action.test.ts`: Verify `submitProjectAction` rejects invalid GitHub URLs, enforces deadline boundaries, and validates custom fields against schema.
- `packages/core/test/validation.test.ts`: Verify GitHub URL regex test suite (valid repositories, invalid URLs, malicious protocols).

---

## 10. Verification

Before marking Phase 03 complete, verify:
```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```
Manual checks:
- Log in as a team leader and verify overview page displays current status and countdown.
- Add team members up to limit; verify adding beyond limit is disabled and rejected by server.
- Remove a team member; verify modal confirmation works and capacity updates.
- Submit a project with a valid GitHub URL and `.md` file; verify file uploads to Supabase Storage and markdown preview renders cleanly.
- Attempt submission after setting deadline to the past; verify server action rejects with `Submission deadline has passed`.

---

## 11. Definition of Done

- [ ] Leader portal accessible only to authenticated users with a registered team.
- [ ] Team overview displays live status badge and submission deadline countdown.
- [ ] Member management allows adding, editing, and removing members.
- [ ] Adding members beyond `max_members_per_team` is rejected on frontend and backend.
- [ ] Team members are database records only with zero authentication accounts created.
- [ ] Project submission accepts and validates GitHub URLs.
- [ ] Markdown file upload is restricted to `.md`, < 5MB, and stored in private Supabase bucket.
- [ ] Submission deadline is strictly enforced server-side using UTC comparison.
- [ ] In-browser markdown preview renders correctly.
- [ ] All code written in strict TypeScript (`.ts` / `.tsx`).
- [ ] All automated tests pass cleanly.

---

## 12. Completion Report Template

```markdown
### Phase 03 Completion Report
- **Status**: Complete / Incomplete
- **Artifacts Created**: [List pages, server actions, components]
- **Verification Results**:
  - `pnpm lint`: Pass / Fail
  - `pnpm typecheck`: Pass / Fail
  - `pnpm test`: Pass / Fail
  - `pnpm build`: Pass / Fail
- **Features Verified**:
  - Leader auth guard: Pass / Fail
  - Member management & capacity enforcement: Pass / Fail
  - GitHub URL validation: Pass / Fail
  - Markdown upload & storage RLS: Pass / Fail
  - Submission deadline enforcement: Pass / Fail
- **Deviations / Blockers**: None
- **Next Step**: Await user command to proceed to Phase 04.
```
