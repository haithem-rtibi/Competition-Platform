# Antigravity Agent Guidelines & Rules of Engagement

This document contains permanent instructions for all AI coding agents working on the **Competition Platform** codebase.

Every agent MUST strictly adhere to these instructions across all execution sessions.

---

## 1. Sources of Truth

Before making any architectural, database, UI, UX, security, or implementation changes, every agent MUST read:

1. **`goal.md`** — Local-only v1 product, functional, and UX spec (when present on disk; gitignored).
2. **`implementation_plan.md`** — Local approved technical design document (when present for the active milestone).
3. **`AGENTS.md`** — This permanent operational rules file.
4. **The specific phase file** — Local-only files in `docs/phases/PHASE-XX-*.md` (when present on disk; gitignored).

If any ambiguity arises:
- `goal.md` defines what the product must do.
- `implementation_plan.md` defines how the architecture and security models are structured.
- Phase files define the exact scope, boundaries, and definition of done for the current step.

---

## 2. Strict Execution Rule

> [!IMPORTANT]
> **Implement ONLY the Current Assigned Phase**
> - The agent must implement **ONLY** the specific phase requested by the user.
> - The agent must **NOT** begin or implement features belonging to subsequent phases.
> - Out-of-scope features for the current phase must remain unbuilt until their designated phase is explicitly invoked.

---

## 3. Review Rule (Pre-Completion Verification)

Before declaring any phase complete or presenting results to the user, the agent MUST perform a comprehensive internal review:

1. **Requirement Comparison**: Review all changes against `goal.md` to ensure zero requirement omissions.
2. **Architecture Comparison**: Compare implementation against `implementation_plan.md` to ensure architectural integrity.
3. **Phase Scope Verification**: Verify that all items in the current phase file's Scope and Requirements are implemented, and nothing Out of Scope was prematurely added.
4. **Security Audit**:
   - Verify that actor identity is derived strictly from `auth.uid()` for user-facing actions.
   - Verify that client inputs (`user_id`, `actor_id`, `role`, privileged `team_id`) are never trusted.
   - Verify that `SECURITY DEFINER` functions specify `SET search_path = public, pg_temp;`.
   - Verify that `SUPABASE_SERVICE_ROLE_KEY` and `TURNSTILE_SECRET_KEY` are never exposed to browser bundles.
   - Verify that critical entity fields (`teams.status`, `teams.leader_id`, `teams.competition_id`) cannot be tampered with by regular users or proxy interception.
5. **Database Audit**:
   - Verify that every table has Row Level Security (RLS) enabled.
   - Verify that unique constraints and row locks (`FOR UPDATE`) protect all concurrency-sensitive operations.
   - Verify that the single and permanent team leader invariant is preserved (`is_leader = TRUE`, partial unique index `uq_team_single_leader`, trigger `tr_guard_team_leader`).
6. **Defect Remediation**: Fix all issues discovered during the review before proceeding.
7. **Rerun Verification**: Rerun all lint, typecheck, test, and build commands until zero errors remain.

---

## 4. Language & TypeScript Rule

> [!CAUTION]
> **Strict TypeScript-First Policy**
> - **All application code** must be written in TypeScript (`.ts`) or React TypeScript (`.tsx`).
> - **Do NOT use JavaScript** (`.js`, `.jsx`) for application source code.
> - JavaScript files (`.js`, `.mjs`, `.cjs`) are permissible ONLY when a specific tooling, bundler, or configuration requirement genuinely necessitates it (e.g. Tailwind config, PostCSS).
> - Use strict TypeScript compiler settings (`strict: true`, `noImplicitAny: true`).
> - **NEVER use `any`** to bypass type errors. Define proper TypeScript interfaces and domain types in `@competition/core`.

---

## 5. Database & Supabase Rules

When interacting with Supabase or writing database code:

1. **Use Supabase MCP**: Inspect actual Supabase state through Supabase MCP tools (`list_tables`, `list_migrations`, etc.). Never guess the schema.
2. **Never Disable RLS**: Row Level Security must be enabled on every table. Never disable RLS for convenience.
3. **Never Expose Service Role Credentials**: The service-role key must be confined strictly to server-side Next.js Server Actions and route handlers. Never expose it to the browser.
4. **Verify RPC Permissions**:
   - User-facing RPCs (`fn_move_team_member`, `fn_add_team_member`, `fn_remove_team_member`) must be granted to `authenticated` and revoked from `PUBLIC` and `anon`.
   - Server-only provisioning RPCs (`fn_register_team_leader`) must be granted strictly to `service_role` and revoked from `PUBLIC`, `anon`, and `authenticated`.
5. **Verify Concurrency Invariants**:
   - Member movement and addition must lock target team rows with `FOR UPDATE` before checking capacity limits.
   - To eliminate deadlocks, locks across multiple teams must be acquired in consistent, deterministic order (`ORDER BY id`).
   - The secondary `BEFORE INSERT OR UPDATE ON team_members` trigger must guard capacity at the table level.
6. **Enforce Single & Permanent Team Leader Invariant**:
   - Every team has exactly one designated leader (`is_leader = TRUE` on `team_members`).
   - A team leader is permanent and **immutable**: cannot be demoted, cannot be transferred to another team, and cannot be removed/deleted.
   - In UI boards (admin drag & drop, team rosters), the leader card must be locked (drag handle removed, transfer buttons hidden, delete button hidden).
   - In database functions and triggers, `tr_guard_team_leader` must strictly block any update or delete affecting a team leader.
7. **Enforce Team Status & Field Immutability (Anti-Tampering)**:
   - Regular users and team leaders must NEVER be able to alter `teams.status`, `teams.leader_id`, or `teams.competition_id` (e.g. via direct REST API or proxy manipulation).
   - Only verified administrators (`is_competition_admin(competition_id)`) can modify `teams.status` or `teams.leader_id`.
   - `teams.competition_id` is permanently immutable.
   - The database trigger `tr_guard_team_immutability` must remain active and enforced on `teams`.

---

## 6. Frontend, UI & React Hydration Rules

1. **Hydration Mismatch Prevention**:
   - Avoid rendering non-deterministic data or locale-dependent dates (`new Date().toLocaleString()`) directly during SSR without hydration guards (`suppressHydrationWarning`, mounted checks, or static ISO representations).
2. **Mobile & Responsive Standards**:
   - Mobile navigation must use responsive sidebar drawers with accessible toggle buttons placed on the header's left side.
   - Sidebar and drawer transitions must be smooth CSS transforms.
   - Prevent ugly browser scrollbars on overflow containers (`scrollbar-none` or modern sleek scrollbars).
   - Sign-out / Logout actions must always use distinct red destructive styling (`text-destructive` / `bg-destructive/10`).

---

## 7. Quality & Verification Gates

Before completing any phase, the agent must run and pass the following quality commands across the monorepo:

```bash
# 1. Monorepo linting
pnpm lint

# 2. Monorepo TypeScript typecheck
pnpm typecheck

# 3. Monorepo unit and integration tests
pnpm test

# 4. Monorepo production build
pnpm build
```

- Execute phase-specific manual and automated verification items listed in the phase file.
- **Never hide or ignore failures**. Every compiler warning, type error, or failing test must be resolved.

---

## 8. Completion & Hand-Off Rule

After the current phase passes all review and verification checks:

1. **Produce a Completion Report**: Generate a clear, structured report following the phase file's completion template:
   - Status (Complete / Incomplete)
   - Created and modified artifacts
   - Test and build verification results
   - Verified security and database items
   - Any deviations or remaining risks
2. **STOP Execution**:
   - Do **NOT** automatically continue to the next phase.
   - Await explicit user review, feedback, and command before proceeding.

---

## 9. Git & Commit Protocol (Conventional Commits & Clean History)

Every agent working on this codebase MUST follow strict version control hygiene:

1. **Atomic Commits Enforcement**:
   - Commits must represent single, logical, and coherent units of work (e.g. one feature, one bug fix, one refactor).
   - Never commit broken or half-implemented states. All quality gates (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`) MUST pass with zero errors BEFORE creating a commit.
2. **Strict Conventional Commits Standard**:
   - Every commit message MUST be written in English.
   - Structure format:
     ```text
     <type>(<scope>): <imperative summary in lowercase without period>

     [optional detailed body explaining WHAT was changed and WHY]
     ```
   - **Allowed Types**:
     - `feat`: A new user-facing feature, portal page, or capability.
     - `fix`: A bug fix, regression repair, or logic correction.
     - `docs`: Documentation updates, manuals, or README edits.
     - `refactor`: Code restructuring without altering external functionality or API contracts.
     - `test`: Adding, repairing, or updating test suites.
     - `chore`: Tooling, workflow, dependencies, or repository configuration.
   - **Recognized Scopes**:
     `core`, `database`, `ui`, `web`, `admin`, `leader`, `judge`, `auth`, `security`, `ci`, `cms`, `scoring`.
3. **Forbidden Commit Practices**:
   - **NEVER** use vague, lazy, or one-word commit messages (e.g. `wip`, `update`, `fix`, `changes`, `done`, `commit`).
   - **NEVER** write commit messages in non-English languages.
   - **NEVER** commit secret files, API keys, service role credentials, or environment files (`.env`, `.env.local`, `.env*.local`). Always verify with `git status` prior to staging.
   - **NEVER** force-push (`--force`) to `main` or `master` branches.

