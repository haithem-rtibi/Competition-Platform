# Changelog

All notable changes to **Competition Platform** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased] — Planned for v2.0.0-beta.1

See the [v2.0 Roadmap in README.md](README.md#-roadmap-competition-platform-v20-in-development) for the full upcoming architecture, including:
- Hybrid Database & Auth (`Drizzle ORM` + `Supabase` or standalone `Better Auth` with OIDC/SAML SSO)
- `@competition/cache` (`Upstash Redis` / `ioredis` / memory fallback)
- Multi-tier RBAC (`Platform Super-Admin` vs `Hackathon Admin`), path/subdomain/custom-domain routing, and 4-profile `/install` wizard + Docker Compose profiles
- Dual Theme Engine (`Google Material 3` + `Classic`) and Elementor-style visual Block Page Builder
- Hardened Capture The Flag (`CTF`) engine with per-team HMAC flags, cross-team alert detection, and wave/prerequisite download guards
- Multi-provider AI engine (`Request Review` / `Auto` / `Turbo`), anti-cheating sentinel, optional `pgvector` RAG, ERP webhooks, and role-scoped MCP servers
- Standalone `apps/docs` documentation server (`Fumadocs` + `llms.txt` + Docs MCP server)
- 4K TV real-time animated leaderboard and Command Center APIs prepared for future Expo mobile & Tauri v2 desktop apps

---

## [1.0.0] — Initial Open-Source Release

### Added
- **Monorepo Architecture**: `pnpm` workspaces + Turborepo (`apps/web`, `packages/core`, `packages/database`, `packages/ui`).
- **Leader-Only Authentication**: Low-friction participant model where only team leaders register and manage rosters.
- **Admin Console (`/admin`)**: Executive overview, drag-and-drop team board (`@dnd-kit`), registration approval queue, roster directory, project submissions viewer, CMS (landing, committee, branding, rules, announcements), custom submission fields, feature flags, CAPTCHA settings, audit logs, and built-in operational manual.
- **Judge / Reviewer Portal (`/judge`)**: Flexible multi-paradigm review modes (`quota_consensus`, `exclusive_claim`, `open_review`), configurable claim lock timeouts, blind reviewing mode, and atomic claim/release RPCs (`fn_claim_submission`, `fn_release_submission`).
- **Dynamic Multi-Criteria Scoring & Adaptive Podium**: Weighted criteria, idempotent score updates, and configurable winner counts with server-enforced score visibility.
- **Database Security & Invariants**: 12 versioned PostgreSQL migrations with default-deny RLS, `FOR UPDATE` ordered locking, permanent single-leader trigger, team field immutability trigger, competition-scoped storage policies, and hardened `SECURITY DEFINER` RPCs.
- **Open-Source Governance & CI**: GitHub Actions CI (`typecheck`, `lint`, `test`, `build`), Dependabot, issue/PR templates, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and `CREDITS.md`.

### Fixed
- Added missing `POST /api/auth/logout` route handler used by Admin, Judge, and Leader sidebars.
- Added default `logo.svg` and `app/icon.svg` assets to prevent `404` responses on fresh deployments.
- Removed unused `logoutAction` import from Judge layout and neutralized default seed organization/timezone values.
- Removed stray scratch previews and duplicate docs; updated `docs/DEPLOYMENT.md` to cover all 12 SQL migrations.
