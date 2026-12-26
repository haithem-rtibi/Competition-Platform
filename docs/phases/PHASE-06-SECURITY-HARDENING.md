# Phase 06: Security Hardening, Audit Logging & Rate Limiting

---

## 1. Phase

- **Phase Number**: 06
- **Phase Name**: Security Hardening, Audit Logging & Rate Limiting
- **Objective**: Conduct a comprehensive security audit of Row Level Security (RLS) policies, implement rate limiting and abuse mitigation, verify complete audit logging across all administrative and mutating actions, enforce HTTP security headers, sanitize file uploads, and eliminate IDOR, mass-assignment, and search-path injection vulnerabilities.

---

## 2. Dependencies

- **Previous Phases Required**: 
  - Phase 01 (Lean Foundation & Core Database Schema)
  - Phase 02 (Public Website, CMS & Leader Registration)
  - Phase 03 (Team Leader Portal & Submissions)
  - Phase 04 (Admin Dashboard & Team Management)
  - Phase 05 (Scoring & Leaderboard)
- **What This Phase Enables**: 
  - Guarantees that the application is production-secure before public deployment.
  - Enables Phase 07 (Testing & Deployment) by establishing a hardened system ready for verification and release.

---

## 3. Scope

- **Row Level Security (RLS) Comprehensive Audit**:
  - Verification that RLS is enabled on 100% of PostgreSQL tables.
  - Validation of default-deny posture: unauthenticated queries to private tables return empty sets or errors.
  - Verification of competition-scoped roles: users with role `'leader'` cannot access `/admin` or invoke admin RPCs; leaders cannot read or edit submissions belonging to other teams.
- **Server-Side Authorization & IDOR Elimination**:
  - Verification that every Server Action and Route Handler derives actor identity from `auth.uid()`.
  - Zero trust for client-provided `user_id`, `actor_id`, `role`, or `team_id`.
  - Elimination of mass-assignment: all mutation payloads validated with strict Zod schemas with `.strict()` parsing.
- **Rate Limiting & Abuse Protection**:
  - Implementation of rate limiting middleware for sensitive endpoints:
    - Registration endpoint (`/register`): max 5 attempts per IP per 10 minutes.
    - Login endpoint (`/login`): max 10 attempts per IP per 5 minutes.
    - Project submission endpoint (`/leader/submission`): max 20 updates per hour.
  - Cloudflare Turnstile CAPTCHA verification enforcement on registration and public submission actions.
- **Upload Security & Content Sanitization**:
  - Markdown upload security: MIME type verification, extension check (`.md`), maximum file size check (< 5MB), and stored in private Supabase bucket.
  - Branding SVG logo sanitization using strict XML parsing/sanitization to prevent stored Cross-Site Scripting (XSS).
- **HTTP Security Headers**:
  - Configuration in Next.js `next.config.ts` / OpenNext middleware:
    - `Content-Security-Policy` (CSP)
    - `X-Frame-Options: DENY`
    - `X-Content-Type-Options: nosniff`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
    - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- **Audit Logging Complete Coverage**:
  - Verification that audit records are written for:
    - `MOVE_MEMBER`, `ADD_MEMBER`, `REMOVE_MEMBER`, `UPDATE_TEAM`
    - `CONFIRM_LEADER`, `REJECT_LEADER`
    - `OPEN_REGISTRATION`, `CLOSE_REGISTRATION`, `UPDATE_SETTINGS`
    - `UPDATE_BRANDING`, `UPDATE_RULE`, `UPDATE_ANNOUNCEMENT`, `UPDATE_SCORE`
  - Audit logs viewer in `/admin/security/audit-logs` with searchable actor, action, timestamp, and JSON diff inspector.

---

## 4. Out of Scope

- Implementing core business features or UI flows (completed in Phases 01–05).
- Final production Cloudflare deployment scripts and release tagging → Phase 07.

---

## 5. Requirements

### 5.1 Functional Requirements
- Security must take precedence over convenience or scalability: *"Security is more important than scalability"* (`goal.md` Section 58).
- A malicious client tampering with request payloads must never be able to move a member, change scores, or bypass registration deadlines.
- Rate limits must gracefully return `429 Too Many Requests` with a clear retry-after message.
- Destructive operations and security events must leave an auditable trace in `audit_logs`.

### 5.2 Technical Requirements
- **TypeScript-first**: All security utilities, rate limiting helpers, and middleware must use `.ts`.
- No sensitive keys (`SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`) can be exported or accessible to client bundles.
- All `SECURITY DEFINER` functions must maintain `SET search_path = public, pg_temp;`.

### 5.3 UI/UX Requirements
- Graceful error states for rate-limited users ("Too many requests. Please try again in 5 minutes.").
- Visual diff viewer in the Audit Logs table highlighting changed attributes in green/red.

---

## 6. Database Specification

### 6.1 Database Policies Audit
Verify policies for each table:
- `organizations`: Public read; Admin CRUD.
- `competitions`: Public read active; Admin CRUD.
- `competition_settings`: Public read non-secret fields; Admin CRUD.
- `profiles`: Users read own; Admin reads all.
- `competition_roles`: Users read own; Admin reads all.
- `teams`: Public reads confirmed if `public_teams_enabled = true`; Leaders read own; Admin CRUD.
- `team_members`: Public reads confirmed if allowed; Leaders read/write own team; Admin CRUD.
- `submissions`: Leaders read/write own before deadline; Admin reads all; Public has no access.
- `scores`: Judges/Admins read/write; Public has no direct table access (views only aggregate scores if allowed).
- `audit_logs`: Admin read-only; no direct client write access (written via server functions/RPCs).
- `registration_attempts`: Service role only; no client access.

---

## 7. Security Specification

- **Cross-Site Scripting (XSS)**: All markdown and SVG content parsed and sanitized with strict allowlists.
- **Cross-Site Request Forgery (CSRF)**: Next.js Server Actions with built-in origin validation and SameSite cookies.
- **Insecure Direct Object Reference (IDOR)**: Team ID and user ID derived from authenticated session tokens.
- **SQL Injection**: Excluded via Supabase parameterization and PostgreSQL prepared statements.
- **Search Path Hijacking**: Prevented via `SET search_path = public, pg_temp;` on all `SECURITY DEFINER` functions.

---

## 8. Implementation Details

### 8.1 Files to Create / Modify
- `apps/web/lib/security/rate-limit.ts`: Rate limiting utility.
- `apps/web/lib/security/sanitize.ts`: SVG and markdown sanitization helpers.
- `apps/web/lib/security/headers.ts`: HTTP security headers configuration.
- `apps/web/next.config.ts`: Security headers integration.
- `apps/web/app/(admin)/admin/security/audit-logs/page.tsx`: Audit log search and JSON diff viewer.
- `apps/web/test/security/rls.test.ts`: Automated RLS policy test suite.
- `apps/web/test/security/rate-limit.test.ts`: Rate limit test suite.

---

## 9. Testing Specification

### 9.1 Automated Tests
- `apps/web/test/security/rls.test.ts`:
  - Test anonymous client cannot read `audit_logs`, `registration_attempts`, or unpublished rules.
  - Test leader cannot read another team's submission.
  - Test leader cannot insert score into `scores`.
  - Test non-admin cannot invoke `fn_move_team_member`.
- `apps/web/test/security/rate-limit.test.ts`:
  - Test 6th registration attempt from same IP within 10 minutes returns 429 status.
- `apps/web/test/security/sanitize.test.ts`:
  - Test SVG uploader strips `<script>` tags, event handlers (`onload`, `onerror`), and external entities.

---

## 10. Verification

Before marking Phase 06 complete, verify:
```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```
Manual security checks:
- Verify inspecting network responses in browser DevTools shows all security headers present (CSP, X-Frame-Options, HSTS).
- Verify client bundle contains zero references to `SUPABASE_SERVICE_ROLE_KEY` or `TURNSTILE_SECRET_KEY`.
- Perform rapid registration requests to trigger rate limiting and verify friendly 429 response.
- Review `/admin/security/audit-logs` and verify every mutation performed in Phase 04/05 has a timestamped audit record.

---

## 11. Definition of Done

- [ ] 100% of database tables have RLS enabled and verified.
- [ ] No client can access `registration_attempts` or `audit_logs` directly.
- [ ] Rate limiting active on registration and login endpoints.
- [ ] HTTP Security Headers configured in Next.js configuration.
- [ ] SVG logo uploads are sanitized to prevent stored XSS.
- [ ] Markdown file uploads validated for extension, MIME type, and size limit (< 5MB).
- [ ] Audit logs capture all admin mutations with old and new values.
- [ ] All code written in strict TypeScript (`.ts` / `.tsx`).
- [ ] All security tests pass cleanly.

---

## 12. Completion Report Template

```markdown
### Phase 06 Completion Report
- **Status**: Complete / Incomplete
- **Artifacts Created**: [List security utilities, tests, header configs]
- **Verification Results**:
  - `pnpm lint`: Pass / Fail
  - `pnpm typecheck`: Pass / Fail
  - `pnpm test`: Pass / Fail
  - `pnpm build`: Pass / Fail
- **Security Audit Summary**:
  - RLS Policies Verified: Pass / Fail
  - IDOR & Authorization Checks: Pass / Fail
  - Rate Limiting Verified: Pass / Fail
  - Security Headers Active: Pass / Fail
  - File Upload Sanitization: Pass / Fail
- **Deviations / Blockers**: None
- **Next Step**: Await user command to proceed to Phase 07.
```
