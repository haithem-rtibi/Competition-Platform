# Phase 02: Public Website, Dynamic CMS & Leader Registration

---

## 1. Phase

- **Phase Number**: 02
- **Phase Name**: Public Website, Dynamic CMS & Leader Registration
- **Objective**: Build the dynamic public website (landing page, rules, announcements feed, public teams showcase) driven by database CMS settings and branding, implement unified login, and build the stateful, fault-tolerant Team Leader registration flow with Cloudflare Turnstile CAPTCHA, server-side deadline enforcement, and transactional rollback.

---

## 2. Dependencies

- **Previous Phases Required**: Phase 01 (Lean Foundation & Core Database Schema).
- **What This Phase Enables**: 
  - Enables Phase 03 (Team Leader Portal & Submissions) by allowing team leaders to register and authenticate.
  - Enables competition participants to discover competition rules, announcements, deadlines, and branding.

---

## 3. Scope

- **Public Landing Page (`apps/web/app/(public)/page.tsx`)**:
  - Dynamic hero section rendering competition title, description, and primary CTA from `competition_settings` / `cms_pages`.
  - Dynamic deadline countdown component displaying remaining time computed in canonical UTC and rendered in the competition's designated IANA timezone (e.g. `'Africa/Tunis'`).
  - Competition schedule, rules summary, announcements preview, sponsor cards, and footer links.
  - Dynamic branding injection (primary, secondary, accent colors, light/dark logos, favicon).
- **Public Rules Page (`apps/web/app/(public)/rules/page.tsx`)**:
  - Published rules list with accordion view, ordered by `display_order`.
- **Public Announcements Page (`apps/web/app/(public)/announcements/page.tsx`)**:
  - Feed of published announcements displaying urgent badges, timestamps, and markdown formatted content.
- **Public Teams Showcase (`apps/web/app/(public)/teams/page.tsx`)**:
  - Grid of confirmed teams displaying team names, member counts, and bios (rendered only if `public_teams_enabled = true`).
- **Team Leader Registration Flow (`apps/web/app/(public)/register/page.tsx`)**:
  - Registration form with full name, email, password, and team name inputs.
  - Cloudflare Turnstile CAPTCHA widget integration.
  - Stateful Next.js Server Action (`registerLeaderAction`):
    - Server-side Turnstile verification via HTTPS POST to Cloudflare API.
    - Registration status pre-check (`status == 'open'`, `NOW() <= registration_deadline`, team capacity < `max_teams`, team name uniqueness).
    - Logging attempt in `registration_attempts` (`initiated`).
    - Supabase Auth `signUp(email, password)`.
    - Privileged execution of `fn_register_team_leader` via server-side service role client.
    - Rollback via `supabaseAdmin.auth.admin.deleteUser(user.id)` upon RPC failure, updating attempt to `compensated` or `compensation_failed`.
  - Pending confirmation screen and email verification notice.
- **Unified Login Page (`apps/web/app/(public)/login/page.tsx`)**:
  - Email/password authentication using Supabase Auth.
  - Role-based redirect routing: Admins directed to `/admin`, Leaders directed to `/leader`.

---

## 4. Out of Scope

- Team Leader internal dashboard, member CRUD, and project submissions → Phase 03.
- Admin dashboard, drag-and-drop team board, and CMS editing interfaces → Phase 04.
- Leaderboard scoring matrix and score evaluation → Phase 05.
- Rate limiting middleware and advanced abuse protection → Phase 06.

---

## 5. Requirements

### 5.1 Functional Requirements
- The landing page must dynamically adapt to changes in `competition_settings` and `cms_pages` without code rebuilds.
- Registration must be automatically blocked on frontend and backend when `NOW() > registration_deadline` or when `registration_status != 'open'`.
- CAPTCHA must be enforced when `captcha_enabled = true` in settings.
- Leader registration must be idempotent and resilient against race conditions on team capacity and team names.
- Authenticated login must securely establish cookies via `@supabase/ssr`.

### 5.2 Technical Requirements
- **TypeScript-first**: All page components, server actions, client components, and hooks must be strictly written in `.ts` or `.tsx`.
- Server Components must fetch CMS and settings directly via Supabase server client.
- Client Components must be marked `'use client'` and handle interactive countdowns, form validation, and CAPTCHA callbacks.
- Passwords must be handled exclusively by Supabase Auth and never logged or stored manually.

### 5.3 UI/UX Requirements
- Strong typography, generous spacing, and modern cards matching `goal.md` standards.
- Clear status badges (`Registration Open`, `Registration Closed`, `Urgent`).
- Friendly, accessible form validation errors with inline messages.
- Accessible theme switching (Light / Dark / System) with zero hydration flicker.

---

## 6. Database & Concurrency Specification

### 6.1 Database Interactions
- Query `competition_settings` and `competitions` with public RLS access.
- Query `rules` where `published = true` ordered by `display_order ASC`.
- Query `announcements` where `published = true` ordered by `publish_date DESC`.
- Query `teams` where `status = 'confirmed'` when `public_teams_enabled = true`.
- Server Action writes to `registration_attempts` via `service_role`.
- Calls `fn_register_team_leader` via `service_role`.

### 6.2 Concurrency & Rollback Invariants
- `fn_register_team_leader` acquires `FOR UPDATE` lock on `competition_settings` and `teams` rows to prevent overfilling max teams.
- Case-insensitive uniqueness check on team name within competition: `LOWER(TRIM(name))`.
- If RPC fails, `supabaseAdmin.auth.admin.deleteUser(user.id)` is immediately invoked, preventing orphaned `auth.users` records.

---

## 7. Security Specification

- **Server-Side CAPTCHA Verification**: Turnstile token is validated directly from Next.js server runtime using `TURNSTILE_SECRET_KEY`.
- **Zero Client Trust**: All inputs (`email`, `fullName`, `teamName`) are validated on the server using Zod schemas (`leaderRegistrationSchema`).
- **Secret Isolation**: `TURNSTILE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are kept exclusively in server environment variables and are never exported to the browser.
- **Generic Error Responses**: Error messages returned to the client are non-leaking and do not reveal whether an email already exists when email confirmation is active.

---

## 8. Implementation Details

### 8.1 Files to Create / Modify
- `apps/web/app/(public)/layout.tsx`: Public layout with dynamic header, branding logo, navigation links, and theme toggle.
- `apps/web/app/(public)/page.tsx`: Dynamic landing page with hero, countdown, features, schedule, and footer.
- `apps/web/app/(public)/rules/page.tsx`: Rules accordion component.
- `apps/web/app/(public)/announcements/page.tsx`: Announcements feed.
- `apps/web/app/(public)/teams/page.tsx`: Public teams showcase.
- `apps/web/app/(public)/register/page.tsx`: Team leader registration page with Turnstile widget.
- `apps/web/app/(public)/login/page.tsx`: Unified login page with role-based routing.
- `apps/web/lib/actions/auth.ts`: Server Actions: `registerLeaderAction`, `loginAction`, `logoutAction`.
- `apps/web/lib/turnstile.ts`: Turnstile token verification helper.
- `apps/web/components/public/`:
  - `countdown-timer.tsx`: Real-time deadline countdown component.
  - `brand-provider.tsx`: Dynamic CSS variable injector for branding colors.
  - `rules-list.tsx`: Interactive rules accordion.
  - `announcements-list.tsx`: Announcements cards feed.
  - `register-form.tsx`: Client registration form with Turnstile integration.

---

## 9. Testing Specification

### 9.1 Automated Tests
- `apps/web/test/turnstile.test.ts`: Verify Turnstile verification helper handles valid and invalid tokens correctly.
- `apps/web/test/register-action.test.ts`: Test `registerLeaderAction` validates inputs, checks deadlines, handles RPC failures, and triggers compensation.
- `packages/core/test/validation.test.ts`: Verify `leaderRegistrationSchema` enforces email format, minimum password length (8 chars), and non-empty names.

---

## 10. Verification

Before marking Phase 02 complete, verify:
```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```
Manual checks:
- Verify public landing page renders dynamic competition name, hero, and countdown.
- Verify theme toggle switches between Light and Dark mode without layout shifts.
- Verify registration rejects submission when deadline is set to the past.
- Verify successful registration transitions through `registration_attempts` and creates `pending` team.

---

## 11. Definition of Done

- [ ] Public landing page dynamically displays branding, deadlines, rules, and announcements.
- [ ] Real-time countdown timer accurately displays time remaining in UTC and competition timezone.
- [ ] Published rules accordion displays rules ordered by `display_order`.
- [ ] Announcements feed displays urgent badges and published dates.
- [ ] Team Leader registration form includes Cloudflare Turnstile CAPTCHA.
- [ ] `registerLeaderAction` coordinates `registration_attempts`, Supabase Auth signup, and `fn_register_team_leader`.
- [ ] Rollback compensation deletes auth user if database registration fails.
- [ ] Unified login page redirects admins to `/admin` and leaders to `/leader`.
- [ ] All code written in strict TypeScript (`.ts` / `.tsx`).
- [ ] All automated tests pass cleanly.

---

## 12. Completion Report Template

```markdown
### Phase 02 Completion Report
- **Status**: Complete / Incomplete
- **Artifacts Created**: [List pages, server actions, components]
- **Verification Results**:
  - `pnpm lint`: Pass / Fail
  - `pnpm typecheck`: Pass / Fail
  - `pnpm test`: Pass / Fail
  - `pnpm build`: Pass / Fail
- **Features Verified**:
  - Public landing page rendering: Pass / Fail
  - Deadline countdown accuracy: Pass / Fail
  - Turnstile CAPTCHA & registration rollback: Pass / Fail
  - Role-based login routing: Pass / Fail
- **Deviations / Blockers**: None
- **Next Step**: Await user command to proceed to Phase 03.
```
