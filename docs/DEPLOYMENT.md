# ☁️ Zero-Cost Cloudflare Workers & Supabase Deployment Guide

> Step-by-step production deployment walkthrough. Deploy a complete competition platform in under 15 minutes with zero VPS costs.

---

## 🎯 Architecture & Infrastructure Summary

- **Frontend & Server Actions**: Cloudflare Workers (Global serverless edge network via `@opennextjs/cloudflare`).
- **Database & Auth**: Supabase (Free-tier managed PostgreSQL with Row Level Security).
- **Storage**: Supabase Storage (`submissions` private bucket).
- **Bot Mitigation**: Cloudflare Turnstile (Free bot challenge).
- **Monthly Cost**: **$0.00 / month** on free tier allowances.

---

## 📋 Prerequisites

Before starting, ensure you have free accounts on:
1. [GitHub](https://github.com)
2. [Supabase](https://supabase.com)
3. [Cloudflare](https://cloudflare.com)
4. Local tools installed: `node >= 20`, `pnpm >= 11`, and `git`.

---

## Step 1: Fork the Repository

1. On GitHub, navigate to the Competition Platform repository.
2. Click **Fork** to create a copy under your personal account or university organization.
3. Clone your fork locally:
   ```bash
   git clone https://github.com/haithem-rtibi/Competition-Platform.git
   cd Competition-Platform
   pnpm install
   ```

---

## Step 2: Provision Supabase Project

1. Log into your [Supabase Dashboard](https://supabase.com/dashboard) and click **New Project**.
2. Name your project (e.g., `tech-hackathon-2026`) and choose a strong database password.
3. Select a region close to your primary participant audience (e.g., `Frankfurt` or `London`).
4. Wait approximately 2 minutes for the database to provision.

---

## Step 3: Run Database Migrations

Open the **SQL Editor** in your Supabase Dashboard and execute the migrations in sequential order from `supabase/migrations/`:

1. `20261007000001_initial_schema.sql` (Creates core tables, enums, and foreign keys)
2. `20261007000002_triggers_and_invariants.sql` (Creates team capacity triggers and invariants)
3. `20261007000003_rls_policies.sql` (Enables RLS across all tables with default-deny)
4. `20261007000004_rpc_functions.sql` (Deploys atomic stored functions: `fn_move_team_member`, `fn_register_team_leader`)
5. `20261007000005_storage_buckets.sql` (Configures the private `submissions` storage bucket)
6. `20261009000001_admins_read_competition_profiles.sql` (Allows admins to inspect competition participant profiles)
7. `20261010000001_enforce_single_permanent_team_leader.sql` (Enforces single permanent team leader index & trigger)
8. `20261010000002_guard_team_status_and_immutability.sql` (Prevents tampering with `teams.status`, `leader_id`, and `competition_id`)
9. `20261010000003_add_competition_organizers_and_storage.sql` (Adds organizing committee table & `organizers` bucket)
10. `20261010000004_branding_storage_bucket.sql` (Adds `branding` storage bucket for logos)
11. `20261120000001_judge_review_system.sql` (Adds Judge portal review modes, `evaluation_assignments`, and claim/release RPCs)
12. `20261123000001_security_hardening_storage_and_judge_rpcs.sql` (Scopes storage write policies per competition & locks judge RPC grants)
13. `supabase/seed/seed.sql` (Seeds initial competition, settings, and criteria)

> **Tip**: If you have the Supabase CLI installed locally, simply run:
> ```bash
> supabase link --project-ref your-project-ref
> supabase db push
> ```

---

## Step 4: Configure Cloudflare Turnstile (CAPTCHA)

1. Go to your [Cloudflare Dashboard](https://dash.cloudflare.com) > **Turnstile**.
2. Click **Add Site**.
3. Name it (e.g. `Hackathon Registration`), add your domain (e.g. `your-domain.workers.dev` or custom domain), and select **Managed** mode.
4. Copy:
   - **Site Key** (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`)
   - **Secret Key** (`TURNSTILE_SECRET_KEY`)

---

## Step 5: Configure Environment Variables

Create `.env.local` for local development or set production environment variables in your deployment environment:

| Variable | Type | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Found in Supabase > Project Settings > API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Anon/public key for browser queries |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Service role key for admin transactions |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public | Cloudflare Turnstile site key |
| `TURNSTILE_SECRET_KEY` | **Secret** | Cloudflare Turnstile secret key |

---

## Step 6: Deploy to Cloudflare Workers via Wrangler

### 1. Authenticate Wrangler with Cloudflare

```bash
pnpm dlx wrangler login
```

### 2. Configure Cloudflare Secrets

Set your secret credentials on Cloudflare Workers:

```bash
cd apps/web
pnpm dlx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
# Enter your service role key when prompted

pnpm dlx wrangler secret put TURNSTILE_SECRET_KEY
# Enter your Turnstile secret key when prompted
```

### 3. Build & Deploy

> [!NOTE]
> For local Windows builds of OpenNext, ensure Windows Developer Mode is enabled or build inside WSL/Linux CI. In GitHub Actions CI (Linux), OpenNext builds natively without permission limitations.

Deploy your application:

```bash
cd apps/web
pnpm run build:worker
pnpm dlx wrangler deploy
```

Wrangler will output your live production URL:
```
https://competition-platform.your-account.workers.dev
```

---

## Step 7: Bootstrap Initial Administrator Account

To grant your user administrator access to the competition console:

1. Sign up a new user via `/register` or in Supabase Auth Dashboard.
2. In the Supabase **SQL Editor**, run the following query replacing your email:

```sql
DO $$
DECLARE
    v_user_id UUID;
    v_comp_id UUID;
BEGIN
    -- 1. Find user ID from auth.users
    SELECT id INTO v_user_id FROM auth.users WHERE email = 'your-email@example.com';
    
    -- 2. Find active competition ID
    SELECT id INTO v_comp_id FROM competitions WHERE status = 'active' LIMIT 1;
    
    -- 3. Grant administrator role
    INSERT INTO competition_roles (competition_id, user_id, role)
    VALUES (v_comp_id, v_user_id, 'admin')
    ON CONFLICT (competition_id, user_id, role) DO NOTHING;
END $$;
```

3. Navigate to `/admin` and log in. You now possess full administrative control over the platform!

---

## Step 8: Post-Deployment Verification Checklist

- [ ] Visit `/` and verify the homepage renders with your seeded competition details.
- [ ] Visit `/login` and confirm the administrator login redirects to `/admin`.
- [ ] In `/admin/cms/branding`, upload your organization logo and choose your brand colors.
- [ ] In `/admin/scores/criteria`, customize your judging criteria and weights.
- [ ] In `/admin/leaderboard`, choose your preferred winner count (1, 3, 5, or custom).
- [ ] Register a test team at `/register` and verify the confirmation in `/admin/registrations`.
- [ ] Verify that HTTP security headers (CSP, HSTS, X-Frame-Options) are active in browser DevTools.
