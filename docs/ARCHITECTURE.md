# 📐 Technical Architecture & System Design

> Architectural baseline, database schema, concurrency controls, and security model for the Competition Platform.

---

## 1. Monorepo Architecture & Package Boundaries

The platform is organized as a high-integrity TypeScript monorepo using `pnpm` workspaces and Turborepo:

```
Competition-Platform/
├── apps/
│   └── web/                   # Next.js 16 App Router application
└── packages/
    ├── core/                  # Pure TypeScript domain models, schemas & utilities
    ├── database/              # Supabase database client & schema generation
    └── ui/                    # Reusable Tailwind CSS UI components
```

### Package Boundary Rules

1. **`@competition/core`**:
   - Zero framework dependencies. Contains pure TypeScript business logic.
   - Houses Zod schemas (`validation.ts`), leaderboard ranking math (`leaderboard.ts`), timezone calculations (`timezone.ts`), domain interfaces (`types/index.ts`), and i18n dictionaries (`i18n/`).
2. **`@competition/database`**:
   - Encapsulates Supabase client instantiation (`client.ts`), database types, and schema helpers.
3. **`@competition/ui`**:
   - Component library containing accessible Radix UI primitives styled with Tailwind CSS (buttons, cards, dialogs, badges, inputs, switches, tables, tooltips).
4. **`apps/web`**:
   - Next.js 16 App Router application. Consumes `@competition/core`, `@competition/database`, and `@competition/ui`.
   - Organizes routes into clear Route Groups:
     - `(public)`: Public homepage, rules, announcements, public teams, leaderboard, registration, login.
     - `(leader)`: Authenticated team leader portal for roster management and deliverable submission.
     - `(judge)`: Authenticated judge/reviewer portal (`/judge`) with flexible review queue and evaluation workspace.
     - `(admin)`: Authenticated administrative console for overview, drag-and-drop board, judges, scoring, and CMS.

---

## 2. Authentication & Participant Model

### The "Leader-Only" Paradigm

A foundational architectural requirement (`goal.md` §3, §18) is **Leader-Only Authentication**:

```mermaid
graph TD
    User["Team Leader"] -->|Signs up with Email & Password| Auth["auth.users (Supabase Auth)"]
    Auth -->|1:1 Linked Profile| Profile["profiles"]
    Auth -->|Scoped Role| CompRole["competition_roles (role = 'leader')"]
    Auth -->|Owns & Manages| Team["teams (leader_id = auth.uid())"]
    Team -->|Has Many (Up to max_members_per_team)| Members["team_members (Pure DB Records)"]
```

- **Normal Team Members**: Pure database rows in `team_members`. They do NOT possess accounts in `auth.users`, passwords, or login sessions.
- **Team Leaders**: Possess an authenticated session in `auth.users` and manage their team roster through the Leader Portal (`/leader`).
- **Administrators**: Authenticated users possessing `role = 'admin'` in `competition_roles`.
- **Judges**: Authenticated users possessing `role = 'judge'` in `competition_roles`.

---

## 3. Database Schema & Relational Integrity

### PostgreSQL Entity Relationship Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ COMPETITIONS : hosts
    COMPETITIONS ||--|| COMPETITION_SETTINGS : configures
    COMPETITIONS ||--o{ COMPETITION_ROLES : grants
    COMPETITIONS ||--o{ TEAMS : contains
    COMPETITIONS ||--o{ SCORE_CRITERIA : defines
    COMPETITIONS ||--o{ RULES : publishes
    COMPETITIONS ||--o{ ANNOUNCEMENTS : broadcasts
    COMPETITIONS ||--o{ AUDIT_LOGS : records
    TEAMS ||--o{ TEAM_MEMBERS : includes
    TEAMS ||--o| SUBMISSIONS : submits
    TEAMS ||--o{ SCORES : evaluated_by
    SCORE_CRITERIA ||--o{ SCORES : measures
    PROFILES ||--o{ COMPETITION_ROLES : holds
    PROFILES ||--o{ TEAMS : leads
```

### Core Relational Tables

| Table Name | Primary Key | Critical Constraints | Purpose |
|---|---|---|---|
| `organizations` | `id (UUID)` | `UNIQUE(slug)` | Sponsoring university or club entity |
| `competitions` | `id (UUID)` | `UNIQUE(slug)` | Competition or hackathon instance |
| `competition_settings` | `competition_id` | Foreign key to `competitions.id` | Deadlines, winner count, visibility flags |
| `profiles` | `id (UUID)` | Foreign key to `auth.users.id` | Leader & admin profile information |
| `competition_roles` | `id (UUID)` | `UNIQUE(competition_id, user_id, role)` | Scoped RBAC permissions (`admin`, `judge`, `leader`) |
| `teams` | `id (UUID)` | `UNIQUE(competition_id, name)` | Competing teams |
| `team_members` | `id (UUID)` | Indexed on `team_id` | Participant rosters (no auth account required) |
| `submissions` | `id (UUID)` | `UNIQUE(team_id)` | Project URL, Markdown docs, custom metadata |
| `score_criteria` | `id (UUID)` | `UNIQUE(competition_id, name)` | Evaluation dimensions with multipliers |
| `evaluation_assignments` | `id (UUID)` | `UNIQUE(team_id, judge_id)` | Judge claiming, lock expiration, and review workflow state |
| `scores` | `id (UUID)` | `UNIQUE(team_id, criteria_id, judge_id)` | Atomic numerical evaluations by judges |
| `audit_logs` | `id (UUID)` | Indexed on `(competition_id, created_at)` | Immutable audit trail of mutations |

---

## 4. Concurrency Invariants & Capacity Enforcement

To prevent race conditions when two leaders or admins concurrently modify teams:

### 1. Ordered Row Locking (`FOR UPDATE`)
In stored procedures such as `fn_move_team_member`, target team rows are locked in consistent, deterministic order:
```sql
PERFORM id FROM teams 
WHERE id IN (p_source_team_id, p_dest_team_id)
ORDER BY id
FOR UPDATE;
```
This guarantees that concurrent operations never deadlock and that the destination capacity count is verified on locked, consistent state.

### 2. Table-Level Trigger Protection
A secondary PostgreSQL trigger `trg_enforce_team_capacity` executes `BEFORE INSERT OR UPDATE ON team_members` to guarantee that direct table mutations can never exceed `max_members_per_team`.

---

## 5. Security & Authorization Model

### Zero Client Trust
Every user-facing privileged operation strictly derives actor identity from `auth.uid()`. Client-supplied parameters such as `user_id`, `actor_id`, or privileged `team_id` are completely ignored for authorization.

### Stored Function Sanitization
All `SECURITY DEFINER` functions specify:
```sql
SET search_path = public, pg_temp;
```
to eliminate search-path injection vulnerabilities.

### Granular RLS Default-Deny
All 17 PostgreSQL tables have Row Level Security enabled. Unauthenticated or unauthorized queries to private tables return empty sets or permission errors.

---

## 6. Cloudflare Workers Edge Deployment

The application runs serverless on Cloudflare Workers using `@opennextjs/cloudflare`:
- **Static Assets**: Served with edge caching through the Cloudflare global CDN via `ASSETS` binding.
- **Server Functions**: Compiled into a lightweight V8 worker bundle executing close to the user with `nodejs_compat`.
- **Database**: Connects to Supabase managed PostgreSQL using HTTPS REST / PostgREST APIs without holding persistent TCP socket pools.
- **VPS Requirement**: 0 servers, 0 SSH keys, 0 maintenance overhead.
