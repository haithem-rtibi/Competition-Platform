# Phase 01: Lean Foundation & Core Database Schema

---

## 1. Phase

- **Phase Number**: 01
- **Phase Name**: Lean Foundation & Core Database Schema
- **Objective**: Establish the Turborepo monorepo structure, pnpm workspaces, strict TypeScript configuration, Tailwind CSS design system preset, foundational packages (`@competition/core`, `@competition/database`, `@competition/ui`), the initial Next.js 16 App Router application skeleton, and the complete versioned PostgreSQL schema, RLS policies, triggers, and RPC functions in `supabase/migrations/`.

---

## 2. Dependencies

- **Previous Phases Required**: None (Starting Phase).
- **What This Phase Enables**: 
  - Enables Phase 02 (Public Website, CMS & Registration) by providing the database tables, RLS policies, Zod validation schemas, domain types, and UI components.
  - Enables all subsequent phases by establishing the workspace monorepo pipeline (`pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`).

---

## 3. Scope

- Monorepo root configuration (`package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.env.example`).
- Package `@competition/core`:
  - Domain models and TypeScript interfaces for all entities.
  - Zod validation schemas for auth, teams, submissions, settings, and CMS.
  - System default constants (20 max teams, 5 max members, 'Africa/Tunis' default timezone).
  - Domain invariants (team capacity, deadline boundaries).
  - Canonical UTC timezone parsing and formatting utilities (`Intl`).
  - English i18n dictionary (`en.json`) and key accessor `t(key, params)`.
  - Typed feature flags registry.
- Package `@competition/database`:
  - Supabase client factories: browser client (`createBrowserClient`), server client (`createServerClient` with Next.js cookie adapters), and server-only admin client (`createAdminClient` with `SUPABASE_SERVICE_ROLE_KEY`).
  - TypeScript database definitions matching the Supabase schema.
  - Typed RPC caller interfaces.
- Package `@competition/ui`:
  - Tailwind CSS preset configuration with semantic CSS variables.
  - ThemeProvider wrapper using `next-themes` (Light, Dark, System).
  - Core shadcn/ui React components in strict TypeScript: `Button`, `Input`, `Textarea`, `Card`, `Badge`, `Dialog`, `Table`, `DropdownMenu`, `Tabs`, `Switch`, `Select`, `Alert`, `Tooltip`, `ScrollArea`, `Toast`.
- App `apps/web`:
  - Next.js 16 App Router skeleton with root `layout.tsx`, global CSS, ThemeProvider integration, and OpenNext configuration file (`open-next.config.ts`).
- Database Migrations (`supabase/migrations/`):
  - `20261007000001_initial_schema.sql`: Core tables, enums, foreign keys, and unique constraints.
  - `20261007000002_triggers_and_invariants.sql`: PostgreSQL triggers for capacity invariants and profile auto-creation.
  - `20261007000003_rls_policies.sql`: Strict Row Level Security policies with default-deny on all tables.
  - `20261007000004_rpc_functions.sql`: Hardened `fn_move_team_member`, `fn_add_team_member`, `fn_remove_team_member`, and server-only `fn_register_team_leader`.
  - `supabase/seed/seed.sql`: Seed data for default organization, competition, initial settings, criteria, rules, and announcements.

---

## 4. Out of Scope

- Implementing the public website UI pages (Hero, Rules page, Announcements feed) → Phase 02.
- Implementing Turnstile CAPTCHA verification endpoints and registration forms → Phase 02.
- Implementing Leader dashboard and member management UI → Phase 03.
- Implementing Submissions form and Markdown upload UI → Phase 03.
- Implementing Admin Teams drag-and-drop board → Phase 04.
- Implementing Scoring matrix and Leaderboard display → Phase 05.
- Deploying to Cloudflare Workers production edge → Phase 07.

---

## 5. Requirements

### 5.1 Functional Requirements
- The repository must build cleanly as a pnpm monorepo using Turborepo.
- Monorepo packages must be correctly linked and resolve through workspace protocols (`workspace:*`).
- The database schema must reflect all entities defined in `goal.md` and `implementation_plan.md`.

### 5.2 Technical Requirements
- **TypeScript-first**: All code in `packages/*` and `apps/*` must be strictly written in `.ts` or `.tsx`. No JavaScript (`.js` / `.jsx`) is allowed for application logic.
- Strict compiler flags: `noImplicitAny: true`, `strict: true`. Never use `any` to bypass type checks.
- Tailwind CSS configuration must support dynamic theme variables (CSS variables) for branding customization.

### 5.3 UI/UX Requirements
- Clean modern design tokens matching shadcn/ui standards.
- High-contrast, accessible light and dark theme variables.

---

## 6. Database Specification

### 6.1 Tables & Schema
1. `organizations`: `id UUID PK DEFAULT gen_random_uuid()`, `name TEXT NOT NULL`, `slug TEXT UNIQUE NOT NULL`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
2. `competitions`: `id UUID PK DEFAULT gen_random_uuid()`, `org_id UUID REFERENCES organizations(id) ON DELETE CASCADE`, `name TEXT NOT NULL`, `slug TEXT UNIQUE NOT NULL`, `description TEXT`, `status TEXT DEFAULT 'draft'`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
3. `competition_settings`: `competition_id UUID PRIMARY KEY REFERENCES competitions(id) ON DELETE CASCADE`, `max_teams INT NOT NULL DEFAULT 20`, `max_members_per_team INT NOT NULL DEFAULT 5`, `registration_status TEXT NOT NULL DEFAULT 'closed'`, `registration_deadline TIMESTAMPTZ`, `registration_timezone TEXT NOT NULL DEFAULT 'Africa/Tunis'`, `submission_deadline TIMESTAMPTZ`, `submission_timezone TEXT NOT NULL DEFAULT 'Africa/Tunis'`, `leaderboard_enabled BOOLEAN NOT NULL DEFAULT TRUE`, `winner_count INT NOT NULL DEFAULT 3`, `show_scores BOOLEAN NOT NULL DEFAULT TRUE`, `show_ranking BOOLEAN NOT NULL DEFAULT TRUE`, `show_team_members BOOLEAN NOT NULL DEFAULT TRUE`, `public_teams_enabled BOOLEAN NOT NULL DEFAULT TRUE`, `rules_enabled BOOLEAN NOT NULL DEFAULT TRUE`, `announcements_enabled BOOLEAN NOT NULL DEFAULT TRUE`, `maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE`, `brand_colors JSONB NOT NULL DEFAULT '{}'::jsonb`, `logos JSONB NOT NULL DEFAULT '{}'::jsonb`, `captcha_enabled BOOLEAN NOT NULL DEFAULT FALSE`, `captcha_site_key TEXT DEFAULT NULL`.
4. `profiles`: `id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`, `full_name TEXT NOT NULL`, `email TEXT NOT NULL`, `avatar_url TEXT`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
5. `competition_roles`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`, `role TEXT NOT NULL CHECK (role IN ('admin', 'judge', 'leader'))`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `CONSTRAINT uq_comp_user_role UNIQUE (competition_id, user_id, role)`.
6. `teams`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `name TEXT NOT NULL`, `leader_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT`, `status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'disabled'))`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `CONSTRAINT uq_comp_team_name UNIQUE (competition_id, name)`, `CONSTRAINT uq_comp_team_leader UNIQUE (competition_id, leader_id)`.
7. `team_members`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE`, `full_name TEXT NOT NULL`, `email TEXT`, `role_title TEXT`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `updated_at TIMESTAMPTZ DEFAULT NOW()`.
8. `registration_attempts`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `email TEXT NOT NULL`, `user_id UUID`, `team_name TEXT NOT NULL`, `status TEXT NOT NULL CHECK (status IN ('initiated', 'auth_created', 'provisioned', 'failed', 'compensated', 'compensation_failed'))`, `error_message TEXT`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `updated_at TIMESTAMPTZ DEFAULT NOW()`.
9. `submission_fields`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `name TEXT NOT NULL`, `label TEXT NOT NULL`, `field_type TEXT NOT NULL CHECK (field_type IN ('url', 'text', 'textarea', 'file'))`, `required BOOLEAN NOT NULL DEFAULT FALSE`, `display_order INT NOT NULL DEFAULT 0`.
10. `submissions`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `team_id UUID NOT NULL UNIQUE REFERENCES teams(id) ON DELETE CASCADE`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `github_url TEXT NOT NULL`, `documentation_path TEXT NOT NULL`, `custom_fields JSONB DEFAULT '{}'::jsonb`, `submitted_at TIMESTAMPTZ DEFAULT NOW()`.
11. `score_criteria`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `name TEXT NOT NULL`, `description TEXT`, `weight NUMERIC NOT NULL DEFAULT 1.0`, `max_score NUMERIC NOT NULL DEFAULT 100.0`, `display_order INT NOT NULL DEFAULT 0`, `CONSTRAINT uq_comp_criteria_name UNIQUE (competition_id, name)`.
12. `scores`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE`, `criteria_id UUID NOT NULL REFERENCES score_criteria(id) ON DELETE CASCADE`, `judge_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT`, `score NUMERIC NOT NULL CHECK (score >= 0)`, `notes TEXT`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `updated_at TIMESTAMPTZ DEFAULT NOW()`, `CONSTRAINT uq_team_criteria_judge UNIQUE (team_id, criteria_id, judge_id)`.
13. `rules`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `title TEXT NOT NULL`, `content TEXT NOT NULL`, `display_order INT NOT NULL DEFAULT 0`, `published BOOLEAN NOT NULL DEFAULT TRUE`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
14. `announcements`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `title TEXT NOT NULL`, `content TEXT NOT NULL`, `priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent'))`, `published BOOLEAN NOT NULL DEFAULT TRUE`, `publish_date TIMESTAMPTZ DEFAULT NOW()`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
15. `cms_pages`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `page_key TEXT NOT NULL`, `content JSONB NOT NULL DEFAULT '{}'::jsonb`, `updated_at TIMESTAMPTZ DEFAULT NOW()`, `CONSTRAINT uq_comp_page_key UNIQUE (competition_id, page_key)`.
16. `feature_flags`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `key TEXT NOT NULL`, `enabled BOOLEAN NOT NULL DEFAULT FALSE`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `CONSTRAINT uq_comp_feature_key UNIQUE (competition_id, key)`.
17. `audit_logs`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE`, `actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL`, `action TEXT NOT NULL`, `entity TEXT NOT NULL`, `entity_id TEXT NOT NULL`, `old_value JSONB`, `new_value JSONB`, `created_at TIMESTAMPTZ DEFAULT NOW()`.

### 6.2 Storage Buckets & Policies
- Storage bucket `submissions`: private bucket.
- Storage RLS:
  - Leaders can read and write objects only in path `submissions/<team_id>/*` where user is confirmed leader of `<team_id>`.
  - Admins can read all objects in `submissions`.
  - Public has no access.

### 6.3 RPC Functions & Privileges
- `fn_move_team_member(p_member_id UUID, p_source_team_id UUID, p_dest_team_id UUID)`:
  - `SECURITY DEFINER` with `SET search_path = public, pg_temp;`.
  - Derives actor strictly from `auth.uid()`.
  - Locks teams with `ORDER BY id FOR UPDATE`.
  - Atomically validates destination capacity, executes move, and logs audit record.
  - `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`.
- `fn_add_team_member(p_team_id UUID, p_full_name TEXT, p_email TEXT, p_role_title TEXT)`:
  - `SECURITY DEFINER` with `SET search_path = public, pg_temp;`.
  - Locks team row `FOR UPDATE`, checks capacity and actor permissions (`auth.uid()`).
  - `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`.
- `fn_register_team_leader(p_user_id UUID, p_competition_id UUID, p_full_name TEXT, p_team_name TEXT)`:
  - `SECURITY DEFINER` with `SET search_path = public, pg_temp;`.
  - Validates `p_user_id` exists in `auth.users`, locks competition settings and teams, creates profile, assigns leader role, creates team with `pending` status, adds leader to `team_members`, logs audit record.
  - **`REVOKE ALL FROM PUBLIC, anon, authenticated; GRANT EXECUTE TO service_role;`**.

---

## 7. Security Specification

- **Zero Trust on Client Identity**: Client-supplied `user_id`, `actor_id`, or `role` are never trusted. All user-facing RPCs derive actor exclusively from `auth.uid()`.
- **Search Path Protection**: All `SECURITY DEFINER` functions explicitly set `search_path = public, pg_temp` to prevent malicious search path hijacking.
- **Service Role Isolation**: `SUPABASE_SERVICE_ROLE_KEY` is strictly confined to server-side code (Next.js server actions / admin client) and is never exported to client-facing bundles.
- **Secrets Management**: `TURNSTILE_SECRET_KEY` is not stored in database tables; it resides exclusively in server environment variables.
- **RLS Default-Deny**: All tables enable Row Level Security immediately upon creation.

---

## 8. Implementation Details

### 8.1 Files to Create
- Root: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.env.example`
- `packages/core/package.json`, `packages/core/tsconfig.json`, `packages/core/src/index.ts`
  - `src/constants.ts`, `src/types/index.ts`, `src/validation/index.ts`, `src/invariants.ts`, `src/timezone.ts`, `src/i18n/index.ts`
- `packages/database/package.json`, `packages/database/tsconfig.json`, `packages/database/src/index.ts`
  - `src/client.ts`, `src/server.ts`, `src/admin.ts`, `src/types.ts`
- `packages/ui/package.json`, `packages/ui/tsconfig.json`, `packages/ui/src/index.ts`
  - `src/theme-provider.tsx`, `src/tailwind.config.ts`, `src/components/*`
- `apps/web/package.json`, `apps/web/tsconfig.json`, `apps/web/next.config.ts`, `apps/web/open-next.config.ts`
  - `app/layout.tsx`, `app/page.tsx`, `app/globals.css`
- `supabase/migrations/20261007000001_initial_schema.sql`
- `supabase/migrations/20261007000002_triggers_and_invariants.sql`
- `supabase/migrations/20261007000003_rls_policies.sql`
- `supabase/migrations/20261007000004_rpc_functions.sql`
- `supabase/seed/seed.sql`

---

## 9. Testing Specification

### 9.1 Automated Tests
- Unit tests for `@competition/core`:
  - `packages/core/test/invariants.test.ts`: Verify team capacity calculation, deadline comparison in UTC.
  - `packages/core/test/validation.test.ts`: Verify Zod schemas reject invalid emails, oversized strings, and malformed URLs.
  - `packages/core/test/timezone.test.ts`: Verify conversion between UTC and IANA timezones (e.g. 'Africa/Tunis').

---

## 10. Verification

Before marking Phase 01 complete, run:
```bash
pnpm install
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```
Ensure all migrations are syntactically valid PostgreSQL statements.

---

## 11. Definition of Done

- [ ] Monorepo workspace initialized with pnpm and Turborepo.
- [ ] Root scripts (`dev`, `build`, `lint`, `typecheck`, `test`) execute without errors.
- [ ] `@competition/core` exports all types, schemas, constants, and utilities in strict TypeScript.
- [ ] `@competition/database` exports browser, server, and admin Supabase client factories.
- [ ] `@competition/ui` exports core shadcn/ui components and ThemeProvider.
- [ ] `apps/web` builds cleanly with Next.js 16 App Router.
- [ ] `supabase/migrations/` contains all 4 versioned migration files + seed script.
- [ ] All `SECURITY DEFINER` RPCs specify `SET search_path = public, pg_temp;`.
- [ ] `fn_register_team_leader` is revoked from `public`, `anon`, and `authenticated`.
- [ ] `fn_move_team_member` and member mutation RPCs use `auth.uid()` and deterministic row locking.
- [ ] Zero JavaScript files used for application code.

---

## 12. Completion Report Template

```markdown
### Phase 01 Completion Report
- **Status**: Complete / Incomplete
- **Artifacts Created**: [List packages, migrations, config files]
- **Verification Results**:
  - `pnpm lint`: Pass / Fail
  - `pnpm typecheck`: Pass / Fail
  - `pnpm test`: Pass / Fail
  - `pnpm build`: Pass / Fail
- **Database Migrations Created**: [List SQL files]
- **Deviations / Blockers**: None
- **Next Step**: Await user command to proceed to Phase 02.
```
