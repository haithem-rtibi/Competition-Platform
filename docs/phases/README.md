# Competition Platform — Multi-Phase Implementation Roadmap

This document outlines the complete multi-phase execution strategy for the **Competition Platform**, mapping every requirement from the authoritative specification (`goal.md`) and the technical design (`implementation_plan.md`) into sequential, independently verifiable milestones.

---

## 1. Complete Phase List & Objectives

| Phase | Identifier & Document | Objective |
|---|---|---|
| **Phase 01** | [PHASE-01-FOUNDATION.md](file:///c:/Users/MSI/Desktop/Competition-Platform/docs/phases/PHASE-01-FOUNDATION.md) | **Lean Foundation & Core Database Schema**: Setup Turborepo monorepo, pnpm workspaces, strict TypeScript, Tailwind preset, core packages (`@competition/core`, `@competition/database`, `@competition/ui`), Next.js 16 skeleton, and versioned PostgreSQL migrations with RLS and RPCs. |
| **Phase 02** | [PHASE-02-PUBLIC-WEBSITE-CMS-REGISTRATION.md](file:///c:/Users/MSI/Desktop/Competition-Platform/docs/phases/PHASE-02-PUBLIC-WEBSITE-CMS-REGISTRATION.md) | **Public Website, Dynamic CMS & Leader Registration**: Build dynamic landing page, rules accordion, announcements feed, public teams showcase, unified login, and fault-tolerant leader registration with Turnstile CAPTCHA and compensation rollback. |
| **Phase 03** | [PHASE-03-LEADER-PORTAL-SUBMISSIONS.md](file:///c:/Users/MSI/Desktop/Competition-Platform/docs/phases/PHASE-03-LEADER-PORTAL-SUBMISSIONS.md) | **Team Leader Portal & Submissions**: Authenticated leader dashboard, member roster management (database records only, zero auth accounts) with capacity limits, and project submission (GitHub validation, Markdown upload to Supabase Storage, custom fields, deadline enforcement). |
| **Phase 04** | [PHASE-04-ADMIN-BOARD-CMS-MANAGEMENT.md](file:///c:/Users/MSI/Desktop/Competition-Platform/docs/phases/PHASE-04-ADMIN-BOARD-CMS-MANAGEMENT.md) | **Admin Dashboard, CMS Management & Drag-and-Drop Team Board**: Executive operational dashboard, full CMS suite (landing, branding, rules, announcements), registration queue, and high-performance `@dnd-kit` Team Board (10–100+ teams, horizontal/vertical scroll, boundary auto-scroll, drag overlay, drop rejection, accessible modal fallback, audit logs). |
| **Phase 05** | [PHASE-05-SCORING-LEADERBOARD.md](file:///c:/Users/MSI/Desktop/Competition-Platform/docs/phases/PHASE-05-SCORING-LEADERBOARD.md) | **Multi-Criteria Scoring & Dynamic Leaderboard**: Configurable evaluation criteria with weights, matrix evaluation interface, dynamic winner count selector (1, 3, 5, custom winners), visibility toggles, and public dynamic leaderboard with adaptive podium. |
| **Phase 06** | [PHASE-06-SECURITY-HARDENING.md](file:///c:/Users/MSI/Desktop/Competition-Platform/docs/phases/PHASE-06-SECURITY-HARDENING.md) | **Security Hardening, Audit Logging & Rate Limiting**: Full RLS audit, server-side authorization audit (`auth.uid()`), rate limiting on sensitive routes, upload sanitization (SVG/Markdown), HTTP security headers, and complete audit log verification. |
| **Phase 07** | [PHASE-07-TESTING-DEPLOYMENT.md](file:///c:/Users/MSI/Desktop/Competition-Platform/docs/phases/PHASE-07-TESTING-DEPLOYMENT.md) | **UX Polish, Testing, Documentation & Cloudflare Deployment**: Responsive QA across viewports, dark/light theme validation, i18n key verification, automated test suite execution, open-source documentation (`README`, `ARCHITECTURE`, `ADMIN`, `SECURITY`, `DEPLOYMENT`), and Cloudflare Workers build verification via `@opennextjs/cloudflare`. |

---

## 2. Dependency & Execution Flow Diagram

```mermaid
flowchart TD
    P1["Phase 01: Lean Foundation & Schema"] --> P2["Phase 02: Public Website & Registration"]
    P2 --> P3["Phase 03: Leader Portal & Submissions"]
    P3 --> P4["Phase 04: Admin Board & CMS"]
    P4 --> P5["Phase 05: Scoring & Leaderboard"]
    P5 --> P6["Phase 06: Security Hardening"]
    P6 --> P7["Phase 07: Testing & Deployment"]

    classDef default fill:#1e293b,stroke:#3b82f6,stroke-width:2px,color:#f8fafc;
    classDef highlight fill:#0f172a,stroke:#10b981,stroke-width:2px,color:#f8fafc;
    class P1,P7 highlight;
```

---

## 3. Important Cross-Phase & Security Dependencies

1. **Schema & Migration Foundation (Phase 01 → All Phases)**:
   All database tables, constraints, triggers, and RPC functions are defined in Phase 01. Subsequent phases must build directly upon these versioned migrations rather than altering tables ad hoc.
2. **Actor Identity Derivation (`auth.uid()`) (Phase 01 → Phases 03, 04, 05, 06)**:
   Privileged RPCs (`fn_move_team_member`, `fn_add_team_member`, `fn_remove_team_member`) derive caller identity strictly from `auth.uid()`. No client-supplied `user_id` or `actor_id` is ever trusted.
3. **Stateful Registration & Compensation (Phase 01 & 02 → Phase 03)**:
   The server-only provisioning RPC `fn_register_team_leader` is restricted strictly to `service_role`. Phase 02 orchestrates registration attempts and compensates failed attempts via `admin.deleteUser(user.id)`, ensuring zero orphaned auth users before Phase 03 leader logins begin.
4. **Capacity Enforcement (Phase 01 & 03 → Phase 04)**:
   Both the leader addition workflow (Phase 03) and the admin drag-and-drop board (Phase 04) rely on the exact same concurrency locking strategy (`FOR UPDATE` row locks on `teams` and capacity checks against `max_members_per_team`).
5. **Canonical Deadlines in UTC (Phase 01 & 02 → Phases 03, 04)**:
   Deadlines are stored as canonical `TIMESTAMPTZ` (UTC). Both registration and submission deadlines are enforced server-side using PostgreSQL `NOW()` comparisons in UTC, while formatted on the client using the competition's IANA timezone identifier (e.g. `'Africa/Tunis'`).
6. **Configurable Winners (Phase 01 & 04 → Phase 05)**:
   The leaderboard engine in `@competition/core` accepts dynamic winner counts (1, 3, 5, custom). Phase 04 configures the count via Admin CMS, and Phase 05 renders the adaptive public podium.

---

## 4. Requirements & Implementation Traceability Matrix

Every requirement from `goal.md` (Sections 1–75) and technical item from `implementation_plan.md` is mapped to its implementing phase and verification method below:

| Requirement / Implementation Item (`goal.md` Section) | Implementing Phase | Verification Method |
|---|---|---|
| **Turborepo Monorepo & pnpm Workspaces** (§2, §3) | **Phase 01** | `pnpm build`, `pnpm lint`, `pnpm typecheck` |
| **Strict TypeScript Policy (.ts / .tsx)** (§2, §66) | **Phase 01** | `pnpm typecheck` with `noImplicitAny: true` |
| **Supabase PostgreSQL Schema & Migrations** (§11, §12) | **Phase 01** | PostgreSQL syntax verification of migrations in `supabase/migrations/` |
| **Row Level Security (RLS) Default-Deny** (§10, §11, §68) | **Phase 01**, **Phase 06** | Automated RLS test suite (`rls.test.ts`) |
| **Atomic Invariant Trigger on Capacity** (§22, §63, §64) | **Phase 01** | Unit test verifying insert fails when `count >= max_members` |
| **Hardened RPC `fn_move_team_member`** (§16, §22, §24) | **Phase 01**, **Phase 04** | Concurrency test with row locks & audit log verification |
| **Server-Only Provisioning `fn_register_team_leader`** (§10, §30) | **Phase 01**, **Phase 02** | Privileges audit: revoked from public/anon/authenticated |
| **Public Landing Page & Dynamic CMS** (§38, §39, §53) | **Phase 02** | Manual check: modifying CMS values updates landing page |
| **Dynamic Countdown Timer & Canonical UTC** (§31, §32, §33) | **Phase 02**, **Phase 03** | Unit test `timezone.test.ts` verifying UTC comparison & IANA format |
| **Cloudflare Turnstile CAPTCHA Integration** (§35, §59) | **Phase 02**, **Phase 06** | Test helper verifying token rejection with mock Cloudflare API |
| **Stateful Registration & Compensation** (§29, §30) | **Phase 02** | Server action test simulating RPC failure & verifying `deleteUser()` |
| **Unified Login with Role Redirection** (§10, §13) | **Phase 02** | E2E login check: leaders routed to `/leader`, admins to `/admin` |
| **Leader Portal & Status Overview** (§8, §30) | **Phase 03** | Auth guard test verifying unauthenticated users are redirected |
| **Leader Member Management (No Auth Accounts)** (§8, §9) | **Phase 03** | DB check: member records created in `team_members` without `auth.users` |
| **Capacity-Enforced Member Additions** (§22, §64) | **Phase 03** | UI test: Add button disabled when team is at capacity |
| **GitHub Repository URL Validation** (§34, §37) | **Phase 03** | Zod regex test suite with valid and invalid GitHub URLs |
| **Markdown Documentation Upload (< 5MB)** (§34, §36) | **Phase 03** | File upload test verifying `.md` validation and storage path |
| **Private Supabase Storage Bucket & RLS** (§36) | **Phase 01**, **Phase 03** | Storage RLS test: team leaders only access `submissions/<team_id>/*` |
| **Server-Enforced Submission Deadline** (§32, §33) | **Phase 03** | Test verifying submission is rejected when `NOW() > deadline` |
| **In-Browser Markdown Live Preview** (§36) | **Phase 03** | Render test of Markdown component with syntax highlighting |
| **Admin Executive Dashboard KPIs** (§13, §14) | **Phase 04** | Render check of teams/participants/submissions progress meters |
| **Admin Teams Drag-and-Drop Board** (§15, §16, §17, §18) | **Phase 04** | Dnd-kit board test with 50+ simulated teams |
| **Boundary Edge Auto-Scrolling & Overlay** (§19, §20) | **Phase 04** | Drag-and-drop manual testing near container edges |
| **Drop Zone Capacity Rejection** (§21, §22) | **Phase 04** | Visual and state rollback test when dropping onto full team |
| **Accessible "Move Member" Modal Fallback** (§23, §55) | **Phase 04** | Keyboard & mobile test: moving member via dropdown modal |
| **Optimistic UI with Rollback** (§25) | **Phase 04** | Network failure simulation: UI reverts and shows toast |
| **Audit Logging of All Admin Actions** (§24, §26, §61) | **Phase 04**, **Phase 06** | Inspection of `audit_logs` entries for moves, edits, and deletions |
| **Search & Filters in Team Management** (§27, §62) | **Phase 04** | Filter test: filtering by available, full, and search query |
| **Destructive Action Confirmation Dialogs** (§28, §57) | **Phase 04** | UI check: dialog confirms deleting teams or removing members |
| **CMS Editors (Landing, Branding, Rules, Announcements)** (§38–§42) | **Phase 04** | Manual update check for all 4 CMS editors |
| **In-Context Documentation (ⓘ) & Global Docs** (§43, §44) | **Phase 04** | Popover click test across all settings forms |
| **Multi-Criteria Scoring System & Weights** (§47) | **Phase 05** | Unit test `leaderboard.test.ts` for weighted sum scoring |
| **Configurable Winner Count (1, 3, 5, Custom)** (§45, §46) | **Phase 05** | UI test: changing winner count adapts podium layout |
| **Adaptive Public Podium & Rankings Table** (§45, §46) | **Phase 05** | Render check of 1-winner pedestal vs 3-winner podium |
| **Leaderboard Visibility Toggles** (§45) | **Phase 05** | Test verifying score data is omitted when `show_scores = false` |
| **Rate Limiting on Sensitive Endpoints** (§58) | **Phase 06** | Test verifying 429 status on burst registration attempts |
| **HTTP Security Headers (CSP, HSTS, X-Frame)** (§58) | **Phase 06** | Header inspection on HTTP response |
| **SVG & Markdown Content Sanitization** (§40, §58) | **Phase 06** | Test stripping malicious `<script>` and event handlers |
| **Comprehensive Viewport QA (Mobile/Tablet/Desktop)** (§54) | **Phase 07** | Manual responsive inspection across standard breakpoints |
| **Dark, Light & System Themes** (§51) | **Phase 07** | Visual check of contrast ratios in Light and Dark modes |
| **Internationalization (i18n) & RTL Readiness** (§50) | **Phase 07** | Test verifying all strings use `t(...)` and `dir="rtl"` layout |
| **Full Automated Test Suite Execution** (§67, §74) | **Phase 07** | `pnpm test` (unit, invariant, and action tests passing 100%) |
| **Open-Source Documentation Suite** (§70, §71, §72) | **Phase 07** | Verification of `README.md`, `ARCHITECTURE`, `ADMIN`, `SECURITY`, `DEPLOYMENT` |
| **Cloudflare Workers Deployment via @opennextjs/cloudflare** (§2, §70) | **Phase 07** | `pnpm build` targeting Cloudflare Workers without a VPS |

---

## 5. Architectural Alignment & Conflict Resolution

During the analysis of `goal.md` and `implementation_plan.md`, the following nuances were explicitly evaluated and resolved:

1. **Role Scoping (`competition_roles`) vs Global Profiles**:
   - *Conflict / Ambiguity*: `goal.md` mentions `profiles` with role fields, which would create collisions if an organization runs sequential competitions over time.
   - *Resolution*: `profiles` stores strictly neutral identity data (`id`, `full_name`, `email`), while permissions are scoped via `competition_roles` (`user_id`, `competition_id`, `role: 'admin' | 'judge' | 'leader'`). This preserves the fork-and-configure model while enabling multi-competition reuse.
2. **CAPTCHA Secret Isolation**:
   - *Conflict / Ambiguity*: `goal.md` mentions CAPTCHA settings under competition configuration.
   - *Resolution*: Public keys (`captcha_enabled`, `captcha_site_key`) are stored in `competition_settings`, but the secret key (`TURNSTILE_SECRET_KEY`) is stored strictly in server environment variables and never in any RLS-accessible database table.
3. **Deployment Path Clarification**:
   - *Conflict / Ambiguity*: `goal.md` leaves Pages vs. Workers open. Current Cloudflare docs recommend Vinext for new standalone apps and maintain OpenNext.
   - *Resolution*: We select **Cloudflare Workers via `@opennextjs/cloudflare`** for its proven `@supabase/ssr` cookie compatibility, native Turborepo monorepo support (`transpilePackages`), and open-source forkability. Future migration to Vinext is supported once Vinext leaves experimental status.
4. **Stateful Registration & Concurrency**:
   - *Conflict / Ambiguity*: Client-invoked signup cannot execute authenticated RPCs if email confirmation is enabled (since `session = null`).
   - *Resolution*: Registration is managed via Next.js Server Actions with stateful tracking in `registration_attempts` and an atomic provisioning RPC `fn_register_team_leader` restricted strictly to `service_role`.

---

## 6. Execution Instructions for Antigravity Agents

When implementing any phase from this roadmap:
1. Read **`AGENTS.md`** at the repository root.
2. Read the specific phase file (e.g. `docs/phases/PHASE-01-FOUNDATION.md`).
3. Implement ONLY the current phase. Do not begin subsequent phases.
4. Run all quality checks (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`).
5. Output the completed Phase Completion Report and STOP.
