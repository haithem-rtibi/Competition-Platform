# Phase 04: Admin Dashboard, CMS Management & Drag-and-Drop Team Board

---

## 1. Phase

- **Phase Number**: 04
- **Phase Name**: Admin Dashboard, CMS Management & Drag-and-Drop Team Board
- **Objective**: Build the comprehensive Admin management platform (`/admin`), including the operational dashboard, CMS management tools (landing page, branding, rules, announcements), registration approval workflow, submissions inspector, in-context documentation, and the **high-performance Drag-and-Drop Team Management Board** supporting 10 to 100+ teams with horizontal/vertical scrolling, boundary auto-scrolling, drag overlay, capacity-aware drop rejection, and keyboard/mobile accessible modal fallbacks.

---

## 2. Dependencies

- **Previous Phases Required**: 
  - Phase 01 (Lean Foundation & Core Database Schema)
  - Phase 02 (Public Website, CMS & Leader Registration)
  - Phase 03 (Team Leader Portal & Submissions)
- **What This Phase Enables**: 
  - Enables administrators to operate, configure, and monitor the competition in real time.
  - Enables administrators to manage team rosters, confirm leaders, move members, and edit CMS content.
  - Enables Phase 05 (Scoring & Leaderboard) by managing teams and submissions ready for scoring.

---

## 3. Scope

- **Admin Layout & Navigation (`apps/web/app/(admin)/layout.tsx`)**:
  - Full admin sidebar navigation (Dashboard, Teams, Members, Registrations, Submissions, CMS, Competition, Security, Documentation).
  - Server-side role guard: verifies `auth.uid()` has `competition_roles.role = 'admin'` for the active competition.
- **Admin Dashboard Overview (`apps/web/app/(admin)/admin/page.tsx`)**:
  - Executive operational KPI cards:
    - Teams count: `12 / 20` (progress bar and capacity alert).
    - Participants count: `57 / 100`.
    - Registration status: `OPEN` / `CLOSED` / `SCHEDULED`.
    - Submissions: `12 submitted / 8 pending`.
    - Time remaining countdowns: Registration closes in `3d 4h`, Submissions close in `7d 2h`.
  - Quick action links to registration toggles, team management, and CMS.
- **CRITICAL FEATURE: Admin Team Management Board (`apps/web/app/(admin)/admin/teams/page.tsx`)**:
  - Built with `@dnd-kit/core` and `@dnd-kit/sortable`.
  - **Multi-Team Board Layout**: displays teams as scrollable columns with leader badges, member cards, and capacity indicators (`4 / 5`).
  - **Scale & Performance (10 to 100+ teams)**:
    - Smooth horizontal and vertical scrolling.
    - Boundary edge auto-scrolling when dragging near screen edges.
    - Memoized team cards and member list items.
    - Floating `DragOverlay` to prevent DOM layout jumps.
  - **Capacity-Aware Drop Zones**:
    - Valid destinations highlight during drag.
    - Full teams (`destination_count >= max_team_size`) visually show red rejection indicators and reject drops.
  - **Accessible Alternative**:
    - Every member card features a `⋮` / `[Move]` button opening a modal dialog with a target team dropdown selector.
  - **Optimistic UI with Rollback**:
    - Instant UI update on drop; calls server action `moveMemberAction`; automatically reverts and shows an error toast if server rejects.
  - **Audit Logging**:
    - Server action invokes `fn_move_team_member` which atomically writes `MOVE_MEMBER` to `audit_logs`.
  - **Search & Filters**:
    - Search by member name/email.
    - Search by team name.
    - Filter by capacity (All, Available, Full).
    - Filter by status (All, Pending, Confirmed, Rejected).
  - **Team Actions**: Create team, rename team, add/remove member, confirm/reject team with confirmation dialogs.
- **Registrations Approval Queue (`apps/web/app/(admin)/admin/registrations/page.tsx`)**:
  - Pending leader registration queue with Confirm, Reject, and Reopen action buttons.
- **Submissions Viewer (`apps/web/app/(admin)/admin/submissions/page.tsx`)**:
  - Table of submitted projects with clickable GitHub repository links, markdown viewer modal, and submission timestamps.
- **Admin CMS Suite**:
  - **Landing Page CMS (`apps/web/app/(admin)/admin/cms/landing/page.tsx`)**: live form to edit hero title, description, CTA, sections, sponsors, and footer.
  - **Branding CMS (`apps/web/app/(admin)/admin/cms/branding/page.tsx`)**: upload sanitized SVG/PNG logo, favicon, dark/light logos, and color pickers for primary/secondary/accent colors.
  - **Rules CMS (`apps/web/app/(admin)/admin/cms/rules/page.tsx`)**: create, edit, reorder (drag or up/down), and publish/unpublish rules.
  - **Announcements CMS (`apps/web/app/(admin)/admin/cms/announcements/page.tsx`)**: create, edit, publish, and set priority flags (normal/urgent).
- **Competition Settings**:
  - **General (`apps/web/app/(admin)/admin/competition/general/page.tsx`)**: name, organization, max teams, max members per team.
  - **Registration (`apps/web/app/(admin)/admin/competition/registration/page.tsx`)**: status toggle (OPEN/CLOSED/SCHEDULED), deadline picker, timezone selector.
  - **Deadlines (`apps/web/app/(admin)/admin/competition/deadlines/page.tsx`)**: submission deadline picker, timezone selector.
  - **Submission Fields (`apps/web/app/(admin)/admin/competition/submission-fields/page.tsx`)**: custom field builder (URL, Text, Textarea, File).
  - **Feature Flags (`apps/web/app/(admin)/admin/competition/features/page.tsx`)**: toggles for registration, leaderboard, rules, captcha, public teams.
- **Security & Audit Logs**:
  - **CAPTCHA (`apps/web/app/(admin)/admin/security/captcha/page.tsx`)**: toggle Turnstile, site key input.
  - **Audit Logs (`apps/web/app/(admin)/admin/security/audit-logs/page.tsx`)**: searchable table with actor, action type, entity ID, and old/new JSON diff viewer.
- **Documentation System**:
  - **Global Docs (`apps/web/app/(admin)/admin/docs/page.tsx`)**: complete operational guide for competition administrators.
  - **In-Context Help**: `<AdminHelp id="setting_key" />` component with `(ⓘ)` popovers explaining each setting and operational impact.

---

## 4. Out of Scope

- Multi-criteria score submission and scoring matrix calculation → Phase 05.
- Dynamic public leaderboard podium and winner configuration UI → Phase 05.
- Production Cloudflare deployment scripts → Phase 07.

---

## 5. Requirements

### 5.1 Functional Requirements
- Admin dashboard must answer: *"What is the current operational state of my competition?"*
- Drag-and-drop member moving must work reliably with 10 to 100+ teams without freezing or breaking scroll.
- Moving a member must be rejected if the target team is full, both visually and on the backend.
- Destructive actions (deleting teams, rejecting registrations, removing members) must require explicit confirmation.
- Changes made in the CMS must immediately update public-facing pages without application redeployments.

### 5.2 Technical Requirements
- **TypeScript-first**: All components, server actions, and hooks must use `.ts` or `.tsx`.
- DnD implementation must use `@dnd-kit/core` with pointer, keyboard, and touch sensors.
- Server Actions must derive caller identity from `auth.uid()` and verify `competition_roles.role = 'admin'`.
- Database mutations must use atomic RPCs (`fn_move_team_member`, `fn_add_team_member`).

### 5.3 UI/UX Requirements
- Professional, high-density operational layout (avoiding childish templates or empty cards).
- Board layout must support horizontal and vertical scrolling with sticky headers and controls.
- Smooth drag overlay following pointer without layout flicker.
- Clear capacity badges on every team (`3 / 5`, `FULL`).

---

## 6. Database & Concurrency Specification

### 6.1 Database Operations
- Query `competition_roles WHERE user_id = auth.uid() AND role = 'admin'` for access control.
- Query `teams` and `team_members` with admin RLS permissions.
- Invoke `fn_move_team_member(p_member_id, p_source_team_id, p_dest_team_id)`:
  - Takes `ORDER BY id FOR UPDATE` locks on both teams.
  - Verifies capacity and atomic transfer.
  - Inserts `MOVE_MEMBER` into `audit_logs`.
- Mutation of `competition_settings`, `rules`, `announcements`, `cms_pages`, `feature_flags`.
- Query `audit_logs` ordered by `created_at DESC` with pagination.

---

## 7. Security Specification

- **Role Verification**: Admin access is verified server-side on every Server Action and layout render.
- **Search Path Safety**: All admin-invoked RPCs enforce `SET search_path = public, pg_temp;`.
- **Audit Logging**: All admin mutations (member moves, setting changes, status updates) generate immutable audit log records.
- **SVG Sanitization**: SVG logos uploaded via branding CMS must be sanitized or validated to prevent stored XSS attacks.

---

## 8. Implementation Details

### 8.1 Files to Create / Modify
- `apps/web/app/(admin)/layout.tsx`: Admin navigation sidebar and security guard.
- `apps/web/app/(admin)/admin/page.tsx`: Executive dashboard overview.
- `apps/web/app/(admin)/admin/teams/page.tsx`: Teams drag-and-drop board.
- `apps/web/app/(admin)/admin/members/page.tsx`: Searchable members directory.
- `apps/web/app/(admin)/admin/registrations/page.tsx`: Registration approval queue.
- `apps/web/app/(admin)/admin/submissions/page.tsx`: Submissions viewer with markdown dialog.
- `apps/web/app/(admin)/admin/cms/`:
  - `landing/page.tsx`, `branding/page.tsx`, `rules/page.tsx`, `announcements/page.tsx`
- `apps/web/app/(admin)/admin/competition/`:
  - `general/page.tsx`, `registration/page.tsx`, `deadlines/page.tsx`, `submission-fields/page.tsx`, `features/page.tsx`
- `apps/web/app/(admin)/admin/security/`:
  - `captcha/page.tsx`, `audit-logs/page.tsx`
- `apps/web/app/(admin)/admin/docs/page.tsx`: Admin operational manual.
- `apps/web/lib/actions/admin.ts`: Server Actions: `moveMemberAction`, `confirmLeaderAction`, `rejectLeaderAction`, `updateSettingsAction`, `updateCmsAction`.
- `apps/web/components/admin/`:
  - `team-board.tsx`: Dnd-kit board container with auto-scroll.
  - `team-column.tsx`: Droppable team card with member list.
  - `member-item.tsx`: Draggable member item with `[Move]` accessible button.
  - `move-member-dialog.tsx`: Accessible move member modal.
  - `drag-overlay-item.tsx`: Floating drag overlay item.
  - `admin-help.tsx`: In-context documentation popover `(ⓘ)`.

---

## 9. Testing Specification

### 9.1 Automated Tests
- `apps/web/test/admin-actions.test.ts`: Test `moveMemberAction` verifies admin role, enforces capacity limits, and creates audit log.
- `apps/web/test/dnd-board.test.ts`: Verify drag-and-drop capacity detection helper rejects drop onto full teams.
- `apps/web/test/admin-guard.test.ts`: Verify non-admin users attempting to invoke admin server actions are rejected with 403 Forbidden.

---

## 10. Verification

Before marking Phase 04 complete, verify:
```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```
Manual checks:
- Verify `/admin` displays operational KPI metrics.
- Render 25+ teams in the Teams Board; verify horizontal/vertical scroll and edge auto-scrolling during drag.
- Drag a member from Team A to Team B; verify immediate update and audit log creation.
- Drag a member into a full team; verify drop is rejected and member returns to source.
- Move a member using the accessible `[Move]` dialog.
- Confirm and reject pending leader registrations in `/admin/registrations`.
- Update branding colors and rules in CMS; verify immediate reflection on public pages.
- Click `(ⓘ)` buttons across settings; verify documentation popovers display accurate explanations.

---

## 11. Definition of Done

- [ ] Admin dashboard renders KPI metrics (teams, participants, registration, submissions, countdowns).
- [ ] DND-Kit Team Board handles large numbers of teams (10 to 100+) smoothly.
- [ ] Boundary auto-scrolling works during drag operations.
- [ ] Drag overlay follows cursor without DOM layout jumps.
- [ ] Full teams reject drops visually and via database rollback.
- [ ] Accessible `[Move]` dialog works as a keyboard/mobile fallback on every member.
- [ ] All member movements write audit log entries in the same transaction.
- [ ] Pending leader registrations can be confirmed, rejected, and reopened.
- [ ] CMS editors allow modifying landing page, branding, rules, and announcements.
- [ ] In-context `(ⓘ)` help buttons explain all operational settings.
- [ ] Non-admins are strictly forbidden from accessing `/admin`.
- [ ] All code written in strict TypeScript (`.ts` / `.tsx`).
- [ ] All automated tests pass cleanly.

---

## 12. Completion Report Template

```markdown
### Phase 04 Completion Report
- **Status**: Complete / Incomplete
- **Artifacts Created**: [List pages, server actions, components]
- **Verification Results**:
  - `pnpm lint`: Pass / Fail
  - `pnpm typecheck`: Pass / Fail
  - `pnpm test`: Pass / Fail
  - `pnpm build`: Pass / Fail
- **Features Verified**:
  - Admin operational KPI metrics: Pass / Fail
  - Multi-team Drag-and-Drop performance: Pass / Fail
  - Edge auto-scrolling & DragOverlay: Pass / Fail
  - Capacity drop rejection & rollback: Pass / Fail
  - Accessible Move Member dialog: Pass / Fail
  - CMS editors & branding live updates: Pass / Fail
  - Audit logging of admin actions: Pass / Fail
- **Deviations / Blockers**: None
- **Next Step**: Await user command to proceed to Phase 05.
```
