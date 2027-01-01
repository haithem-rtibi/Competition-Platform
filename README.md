# 🏆 Competition Platform

> A reusable, open-source competition and hackathon platform designed for universities, student clubs, and tech organizations. Built with Next.js 16 App Router, React 19, Turborepo, and Supabase PostgreSQL + RLS — designed for Cloudflare Workers deployment (verified locally & in CI; live demo coming soon).

[![CI](https://github.com/haithem-rtibi/Competition-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/haithem-rtibi/Competition-Platform/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16.4-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3ECF8E)](https://supabase.com/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20Adapter-F38020)](https://workers.cloudflare.com/)
[![v2 Roadmap](https://img.shields.io/badge/v2.0--beta-in%20development-purple.svg)](#-roadmap-competition-platform-v20-in-development)

---

## 🌟 Key Highlights (`v1.0.0`)

- **Leader-Only Authentication**: Regular team members never need accounts, passwords, or emails. Only designated Team Leaders authenticate and manage team rosters — reducing friction and onboarding drop-off.
- **Flexible Judge & Reviewer Portal (`/judge`)**: Multi-paradigm evaluation workflows configurable per competition:
  - `quota_consensus` — up to `N` independent judges evaluate each team and scores are averaged.
  - `exclusive_claim` — single-judge atomic locking with configurable claim expiry timeouts.
  - `open_review` — free evaluation across all confirmed submissions.
  - Optional **blind reviewing mode** to mask team names during grading.
- **Atomic Capacity & Security Invariants**: Ordered PostgreSQL row locks (`FOR UPDATE`), table-level triggers, permanent single-leader enforcement, immutable team status/ownership guards, competition-scoped storage policies, and hardened `SECURITY DEFINER` RPCs.
- **Drag-and-Drop Roster Board**: Interactive `@dnd-kit` administrative team board with live transfers, capacity enforcement, and accessible keyboard/modal fallbacks.
- **Dynamic Multi-Criteria Scoring & Adaptive Podium**: Weighted criteria, idempotent atomic score updates, qualitative judge feedback, and adaptive display for 1, 3, 5, or custom winner counts with server-enforced score visibility.
- **Built-in Brand CMS & Feature Flags**: Custom theme colors, SVG logo sanitization, rules, announcements, organizing committee profiles, custom submission fields, and feature toggles editable straight from `/admin`.
- **Zero-VPS Serverless Deployment**: Built with `@opennextjs/cloudflare` + Supabase managed PostgreSQL (local & CI verified; configure Upstash Redis REST env vars for distributed edge rate limiting).

---

## 🏗️ Monorepo Overview (`v1.0.0`)

```text
Competition-Platform/
├── apps/
│   └── web/                   # Next.js 16 App Router (Public, /leader, /judge, /admin, /api)
├── packages/
│   ├── core/                  # Pure TypeScript domain models, Zod schemas, ranking math, i18n
│   ├── database/              # Supabase clients and generated database types
│   └── ui/                    # Reusable React 19 UI library (Radix UI + Tailwind CSS)
├── supabase/
│   ├── config.toml            # Local Supabase CLI configuration
│   ├── migrations/            # 12 version-controlled PostgreSQL migrations, RLS & RPCs
│   └── seed/                  # Neutral starter seed data
├── .github/                   # CI workflow, Dependabot, issue & PR templates
└── docs/                      # Architecture, Admin, Security, Deployment & CTF hardening docs
```

---

## 🚀 Quickstart (Local Development)

### Prerequisites

- **Node.js**: `v20+` (recommended: `v22 LTS` — see `.nvmrc`)
- **pnpm**: `v11+` (`npm install -g pnpm`)
- **Supabase**: Cloud project or local [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) + Docker

### 1. Clone & Install

```bash
git clone https://github.com/haithem-rtibi/Competition-Platform.git
cd Competition-Platform
pnpm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env.local
```

Populate `.env.local` (and `apps/web/.env.local` if running app scripts directly) with your Supabase project and optional Cloudflare Turnstile credentials:

```env
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
NEXT_PUBLIC_TURNSTILE_SITE_KEY="1x00000000000000000000AA"
TURNSTILE_SECRET_KEY="1x0000000000000000000000000000000AA"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

> **Never commit `.env`, `.env.local`, or secret keys.** Only `.env.example` belongs in Git.

### 3. Apply Database Migrations

Apply all **12 migrations** in `supabase/migrations/` (plus `supabase/seed/seed.sql`) using the Supabase CLI or SQL Editor:

```bash
supabase db push
# See docs/DEPLOYMENT.md for the full sequential migration list
```

### 4. Run the Development Server

```bash
pnpm dev
```

- Public Site: `http://localhost:3000`
- Team Leader Portal: `http://localhost:3000/leader`
- Judge / Reviewer Portal: `http://localhost:3000/judge`
- Admin Console: `http://localhost:3000/admin`

---

## 🧪 Quality & Verification Gates

```bash
pnpm lint        # Monorepo lint check
pnpm typecheck   # Strict TypeScript compilation check
pnpm test        # 140+ unit and security tests (Vitest)
pnpm build       # Production Next.js & Turborepo build
```

---

## 🔮 Roadmap: Competition Platform v2.0 (In Development)

We are actively building **`v2.0.0-beta.1`** to evolve Competition Platform from a single-hackathon engine into a **featherweight, multi-tenant, AI- & harness-native competition ecosystem** with zero vendor lock-in:

### 1. Hybrid Database, Auth & Cloud Portability
- **Unified `Drizzle ORM` + `PostgreSQL` (`+ pgvector`)** inside the existing Next.js 16 runtime (no heavy Express/NestJS sidecar).
- **Dual Auth Mode**: Choose **Supabase Cloud** (`Auth + RLS + Storage`) **OR** standalone **Better Auth** over raw PostgreSQL (including university/enterprise **`OIDC / SAML / OAuth2` SSO**, 2FA, and `RLS` parity via `app.current_user_id`).
- **`@competition/cache`**: Unified caching & distributed rate limiting supporting **Upstash Redis** (Edge/Cloudflare), **`ioredis`/Valkey** (VPS/Docker), and automatic in-memory fallback.
- **Deploy Anywhere**: Cloudflare Workers, Vercel, or Docker / VPS (`Node.js standalone`).

### 2. Multi-Tenant RBAC, Routing & 4-Profile Installer
- **Tiered Roles**: Strict separation between **Platform Super-Admin (`/platform`)** and isolated **Hackathon Admins (`/[slug]/admin`)**, plus **`ai_agent`** role support.
- **Flexible Routing**: Path-based (`domain.com/hackathon-1`), subdomains (`hackathon-1.domain.com`), and custom domains per event.
- **Flexible Registration Modes**: `leader_only`, `invite_code`, `individual`, and `erp_sso`.
- **Interactive `/install` Wizard & Docker Compose Profiles**:
  1. `ephemeral` — lightweight single-container pop-up mode for one-night events.
  2. `single_event` — dedicated panel for a single competition.
  3. `organizer_suite` — multi-edition console for one university/club running recurring events.
  4. `full_platform` — full multi-tenant ecosystem with `/platform` Command Center.

### 3. Dual Themes, Visual Block Builder & 4K TV Leaderboard
- **Dual Theme System**: Switch cleanly between **Google Material 3 (`M3`)** and **Classic** across Public, Leader, Judge, Admin, and Platform consoles.
- **Elementor-Style Block Page Builder + Custom Page Creator**: Drag-and-drop Zod-validated blocks, starter templates, draft/publish workflow, **AI-assisted block generation**, and **Nano Banana 3** transparent asset/layer generation.
- **4K Auditorium TV Leaderboard (`/[slug]/tv`)**: Real-time SSE/Realtime scoreboard with distinct modes for **24h/48h Hackathons** vs **real-time CTFs** and customizable overtake/clash animations.
- **Built-in SEO & GEO Engine**: Dynamic metadata, XSS-safe JSON-LD (`Event`, `Organization`, `FAQPage`), `sitemap.xml`, `robots.txt`, `llms.txt`, and `llms-full.txt`.

### 4. Hardened CTF Engine & Plugin SDK
- **Core Plugin SDK (`@competition/core/plugins`)**: Typed, fault-isolated extension points for blocks, routes, scoring, webhooks, MCP tools, and AI agents.
- **Hardened CTF Module**: Static and per-team **HMAC-SHA256** dynamic flags, automatic **cross-team flag-sharing detection**, dynamic decay scoring, First Blood tracking, hints, **wave/prerequisite download guards**, and Docker challenge host orchestration (see [docs/CTF-INFRA-HARDENING.md](docs/CTF-INFRA-HARDENING.md)).

### 5. AI-Native Agents, Role-Scoped MCP, ERP Webhooks & Harness Mode
- **Multi-Provider `@competition/ai`**: OpenAI-compatible APIs (OpenAI, DeepSeek, OpenRouter, Ollama, vLLM), Google Gemini / AI Studio, Anthropic Claude, and DeepSeek Native — with encrypted keys, strict token/context budgets, and hard server cutoffs.
- **3 AI Execution Modes**: **`Request Review`** (mandatory human approval queue), **`Auto`** (auto-runs safe actions, queues sensitive mutations), and **`Turbo`** (automated within strict RBAC/RLS/Zod/budget guardrails).
- **Specialized Agents & Anti-Cheating**: Hackathon project rubric assistant, CTF challenge auditor, and deterministic + AI anti-cheat sentinel.
- **Optional `pgvector` RAG**: Off by default; pluggable semantic indexing for rules, announcements, docs, and submissions.
- **Role-Scoped MCP Servers**: Physically isolated endpoints for **`/api/mcp/admin`**, **`/api/mcp/judge`**, **`/api/mcp/team`**, and **`/api/mcp/docs`**.
- **Enterprise ERP Webhooks & Harness-Native Setup**: HMAC-signed event webhooks, `platform.manifest.json`, and a headless CLI so external AI harnesses (`Codex`, `OpenCode`, `T3 Code`, `Claude Code`) can install, configure, and operate the platform.

### 6. Standalone Docs Server (`apps/docs`) & Command Center for Mobile / Desktop
- **Optional `Fumadocs` Server (`apps/docs`)**: Mountable at `domain.com/docs` or `docs.domain.com` with **Public / Private** section controls, `/llms.txt`, raw `.md` endpoints, MCP Docs Server hook, and optional `pgvector` indexing.
- **Client Command Center (`/platform/clients`)**: API & sync registry designed to power future **React Native + Expo** mobile (`apps/mobile`) and **Tauri v2** lightweight desktop (`apps/desktop`) apps.

---

## 📚 Documentation

- [📐 Technical Architecture Guide](docs/ARCHITECTURE.md)
- [🛡️ Security Architecture & Controls](docs/SECURITY.md)
- [🔒 Vulnerability Disclosure Policy](SECURITY.md)
- [⚙️ Administrator & Operator Manual](docs/ADMIN.md)
- [☁️ Deployment & Migrations Guide](docs/DEPLOYMENT.md)
- [🏴 CTF Infrastructure Hardening Blueprint](docs/CTF-INFRA-HARDENING.md)
- [🤝 Contributing Guide](CONTRIBUTING.md)
- [📜 Code of Conduct](CODE_OF_CONDUCT.md)
- [🙏 Open-Source Credits & Packages](CREDITS.md)
- [📝 Changelog](CHANGELOG.md)

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
