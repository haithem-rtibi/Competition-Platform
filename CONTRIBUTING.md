# Contributing to Competition Platform

Thank you for your interest in contributing to **Competition Platform**! This project is an open-source, production-grade tournament and hackathon management platform engineered for universities, developer communities, and innovation challenges.

We welcome contributions from engineers, designers, security auditors, and technical writers.

---

## Code of Conduct

All contributors and participants are expected to adhere to our [Code of Conduct](CODE_OF_CONDUCT.md). Please treat all community members with respect, empathy, and professional integrity.

---

## Monorepo Architecture

This project is organized as a high-performance **pnpm monorepo** managed with **Turborepo**:

```
Competition-Platform/
├── apps/
│   └── web/                   # Next.js 16 App Router (Turbopack, Server Actions, SSR)
├── packages/
│   ├── core/                  # Pure TypeScript domain models, Zod schemas, ranking math
│   ├── database/              # Supabase clients, database types, and server helpers
│   └── ui/                    # Reusable Tailwind CSS UI component library
├── supabase/
│   └── migrations/            # Version-controlled PostgreSQL schemas, RLS & RPCs
└── .github/
    └── workflows/ci.yml       # Automated GitHub Actions CI pipeline
```

---

## Getting Started

### 1. Prerequisites
- **Node.js**: v20+ or v22 LTS (recommended: `22.x`)
- **pnpm**: v11+ (`npm install -g pnpm`)
- **Git**: v2.30+

### 2. Fork & Clone
1. Fork the repository on GitHub to your personal account.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/Competition-Platform.git
   cd Competition-Platform
   ```

### 3. Install Dependencies
```bash
pnpm install
```

### 4. Configure Environment Variables
Copy the example environment file:
```bash
cp .env.example .env.local
```
Update `.env.local` (and `apps/web/.env.local` if needed) with your test Supabase credentials.

> [!CAUTION]
> Never commit `.env.local` or any file containing real API keys or secrets.

### 5. Start Development Server
```bash
pnpm dev
```
The application will be available at [http://localhost:3000](http://localhost:3000).

---

## Development Workflow & Standards

### Branching Strategy
- Always create a dedicated feature or bugfix branch branching from `master` or `main`:
  ```bash
  git checkout -b feat/your-feature-name
  # or
  git checkout -b fix/issue-description
  ```

### Strict TypeScript Policy
- All application source code must be written in strict **TypeScript** (`.ts`, `.tsx`).
- Never use `any` to bypass type safety. Declare proper interfaces or Zod schemas in `@competition/core`.
- Maintain strict typing across Server Actions and database operations.

### Database & Supabase Guidelines
- Every new database table must have Row Level Security (**RLS**) enabled.
- Critical operations must enforce row-level locks (`FOR UPDATE`) and table-level triggers to eliminate race conditions.
- Stored procedures (`SECURITY DEFINER`) must specify:
  ```sql
  SET search_path = public, pg_temp;
  ```

---

## Commit Message Conventions

We enforce the **Conventional Commits** standard. All commit messages must be written in English.

Format:
```text
<type>(<scope>): <short imperative description>

[optional body explaining WHAT and WHY]
```

### Types:
- `feat`: A new feature or portal page (e.g. `feat(judge): add exclusive project claiming lock`)
- `fix`: A bug fix (e.g. `fix(auth): correct redirect path for reviewer login`)
- `docs`: Documentation updates (e.g. `docs: update operational manual`)
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `test`: Adding or updating unit/integration tests
- `chore`: Tooling, dependency, or configuration changes

### Common Scopes:
`core`, `database`, `ui`, `web`, `admin`, `leader`, `judge`, `auth`, `security`, `ci`, `cms`, `scoring`.

---

## Quality Gates & Verification

Before opening a Pull Request, you MUST run and pass all four quality gates locally:

```bash
# 1. Monorepo linting
pnpm lint

# 2. TypeScript compilation check
pnpm typecheck

# 3. Unit and integration tests
pnpm test

# 4. Production build check
pnpm build
```

Every warning, type failure, and failing test must be resolved.

---

## Submitting a Pull Request (PR)

1. Push your branch to your GitHub fork:
   ```bash
   git push -u origin feat/your-feature-name
   ```
2. Open a Pull Request against the `master` (or `main`) branch of the upstream repository.
3. Complete the [Pull Request Template](.github/pull_request_template.md) checklist:
   - Provide a clear description of the problem and your solution.
   - Link the relevant GitHub Issue (`Fixes #123`).
   - Confirm that all quality checks (`pnpm typecheck`, `pnpm test`, `pnpm build`) pass.
4. The automated **GitHub Actions CI** will run on your PR. Ensure all checks are green.
5. Address any feedback provided during code review.

Thank you for helping make Competition Platform better for developers and organizers worldwide!
